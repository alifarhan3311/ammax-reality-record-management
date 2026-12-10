import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Load dotenv if available (local runs); in Kubernetes env vars are already injected
for (const dotenvPath of ['dotenv/config', '../server/node_modules/dotenv/config']) {
  try {
    require(dotenvPath);
    break;
  } catch {}
}

let mongoose;
try {
  mongoose = require('mongoose');
} catch {
  mongoose = require('../server/node_modules/mongoose');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const BATCH_SIZE = 500;

const args = process.argv.slice(2);
const getArg = (prefix) => {
  const match = args.find((arg) => arg.startsWith(`${prefix}=`));
  return match ? match.slice(prefix.length + 1) : undefined;
};

const SOURCE_MONGO_URI = getArg('--source') || process.env.SOURCE_MONGO_URI;
const SOURCE_DB_NAME = getArg('--source-db') || process.env.SOURCE_DB_NAME || 'ammax-records';
const TARGET_MONGO_URI = getArg('--target') || process.env.MONGO_URI;
const TARGET_DB_NAME = getArg('--target-db') || process.env.TARGET_DB_NAME || 'ammaxreality_db';
const OVERWRITE = args.includes('--overwrite') || process.env.SEED_OVERWRITE === 'true';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const toObjectId = (value) =>
  typeof value === 'string' && OBJECT_ID_REGEX.test(value)
    ? new mongoose.Types.ObjectId(value)
    : value;

const toDate = (value) => (typeof value === 'string' && value ? new Date(value) : value);

const JSON_COLLECTIONS = [
  {
    name: 'users',
    file: 'users.json',
    objectIdFields: ['_id', 'createdBy'],
    dateFields: ['createdAt', 'updatedAt', 'lastLoginAt', 'passwordChangedAt']
  },
  {
    name: 'counters',
    file: 'counters.json',
    objectIdFields: ['userId', 'transactionId'],
    dateFields: []
  },
  {
    name: 'transactions',
    file: 'transactions.json',
    objectIdFields: ['_id', 'createdBy', 'assignedAgent'],
    dateFields: ['createdAt', 'updatedAt']
  },
  {
    name: 'auditlogs',
    file: 'auditlogs.json',
    objectIdFields: ['_id', 'actor', 'targetUser', 'transaction'],
    dateFields: ['createdAt', 'updatedAt']
  }
];

function transformDocument(doc, { objectIdFields, dateFields }) {
  const transformed = { ...doc };
  for (const field of objectIdFields) {
    if (transformed[field] !== undefined && transformed[field] !== null) {
      transformed[field] = toObjectId(transformed[field]);
    }
  }
  for (const field of dateFields) {
    if (transformed[field] !== undefined && transformed[field] !== null) {
      transformed[field] = toDate(transformed[field]);
    }
  }
  return transformed;
}

async function upsertBatch(collection, docs) {
  if (docs.length === 0) return { inserted: 0, modified: 0 };
  const ops = docs.map((doc) => ({
    updateOne: {
      filter: { _id: doc._id },
      update: OVERWRITE ? { $set: doc } : { $setOnInsert: doc },
      upsert: true
    }
  }));
  const result = await collection.bulkWrite(ops, { ordered: false });
  return {
    inserted: result.upsertedCount || 0,
    modified: result.modifiedCount || 0
  };
}

async function seedFromJsonFiles(targetDb) {
  for (const config of JSON_COLLECTIONS) {
    const filePath = path.join(DATA_DIR, config.file);
    const raw = await fs.readFile(filePath, 'utf8');
    const docs = JSON.parse(raw);

    if (!Array.isArray(docs) || docs.length === 0) {
      console.log(`[seed:json] ${config.name}: 0 documents (skipped)`);
      continue;
    }

    const collection = targetDb.collection(config.name);
    let inserted = 0;
    let modified = 0;

    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      const batch = docs.slice(i, i + BATCH_SIZE).map((doc) => transformDocument(doc, config));
      const res = await upsertBatch(collection, batch);
      inserted += res.inserted;
      modified += res.modified;
    }

    console.log(
      `[seed:json] ${config.name}: ${inserted} inserted, ${modified} updated, ${docs.length - inserted - modified} skipped (total ${docs.length})`
    );
  }
}

async function copyFromSourceMongo(sourceDb, targetDb) {
  const collections = await sourceDb.listCollections({}, { nameOnly: true }).toArray();
  const names = collections
    .map((c) => c.name)
    .filter((name) => !name.startsWith('system.'));

  if (names.length === 0) {
    console.log(`[seed:atlas] No collections found in source db "${SOURCE_DB_NAME}".`);
    return;
  }

  for (const name of names) {
    const sourceCol = sourceDb.collection(name);
    const targetCol = targetDb.collection(name);
    const cursor = sourceCol.find({}).batchSize(BATCH_SIZE);

    let batch = [];
    let total = 0;
    let inserted = 0;
    let modified = 0;

    for await (const doc of cursor) {
      batch.push(doc);
      total += 1;
      if (batch.length >= BATCH_SIZE) {
        const res = await upsertBatch(targetCol, batch);
        inserted += res.inserted;
        modified += res.modified;
        batch = [];
      }
    }

    if (batch.length > 0) {
      const res = await upsertBatch(targetCol, batch);
      inserted += res.inserted;
      modified += res.modified;
    }

    console.log(
      `[seed:atlas] ${name}: ${inserted} inserted, ${modified} updated, ${total - inserted - modified} skipped (total ${total})`
    );
  }
}

async function main() {
  if (!TARGET_MONGO_URI) {
    throw new Error('MONGO_URI (or --target=...) is required');
  }

  let sourceConn;
  let targetConn;

  try {
    console.log(`[seed] Connecting to target MongoDB (db: ${TARGET_DB_NAME})...`);
    targetConn = await mongoose
      .createConnection(TARGET_MONGO_URI, {
        dbName: TARGET_DB_NAME,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000
      })
      .asPromise();

    if (SOURCE_MONGO_URI) {
      console.log(`[seed] Connecting to source MongoDB (db: ${SOURCE_DB_NAME})...`);
      sourceConn = await mongoose
        .createConnection(SOURCE_MONGO_URI, {
          dbName: SOURCE_DB_NAME,
          serverSelectionTimeoutMS: 10000,
          connectTimeoutMS: 10000
        })
        .asPromise();

      await copyFromSourceMongo(sourceConn.db, targetConn.db);
    } else {
      await seedFromJsonFiles(targetConn.db);
    }

    console.log(`[seed] Completed successfully into "${TARGET_DB_NAME}".`);
  } finally {
    if (sourceConn) await sourceConn.close();
    if (targetConn) await targetConn.close();
  }
}

main().catch((error) => {
  console.error('[seed] Failed:', error.message);
  process.exitCode = 1;
});
