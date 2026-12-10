pipeline {
    agent any

    environment {
        DOCKER_IMAGE = 'alifarhan3311/ammax-reality'
        DEPLOY_REPO  = 'github.com/alifarhan3311/ammax-reality-deployment.git'
        DEPLOY_FILE  = 'k8s/deployment.yaml'
    }

    options {
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timestamps()
    }
    

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.SHORT_COMMIT = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.BUILD_NUMBER}-${env.SHORT_COMMIT}"
                }
                echo "Building ${DOCKER_IMAGE}:${IMAGE_TAG}"
            }
        }

        stage('Build Docker Image') {
            steps {
                sh """
                    docker build \
                        -t ${DOCKER_IMAGE}:${IMAGE_TAG} \
                        -t ${DOCKER_IMAGE}:latest \
                        .
                """
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                        docker push "${DOCKER_IMAGE}:${IMAGE_TAG}"
                        docker push "${DOCKER_IMAGE}:latest"
                        docker logout
                    '''
                }
            }
        }

        stage('Update Deployment Repo') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'github-credentials',
                    usernameVariable: 'GIT_USER',
                    passwordVariable: 'GIT_PASS'
                )]) {
                    sh '''
                        rm -rf ammax-reality-deployment
                        git clone "https://${GIT_USER}:${GIT_PASS}@${DEPLOY_REPO}" ammax-reality-deployment
                        cd ammax-reality-deployment

                        if [ ! -f "${DEPLOY_FILE}" ]; then
                            echo "ERROR: ${DEPLOY_FILE} not found in deployment repo"
                            exit 1
                        fi

                        sed -i "s|image: ${DOCKER_IMAGE}:.*|image: ${DOCKER_IMAGE}:${IMAGE_TAG}|g" "${DEPLOY_FILE}"
                        git diff "${DEPLOY_FILE}"

                        git config user.name "Jenkins CI"
                        git config user.email "jenkins@ammax.local"

                        if git diff --quiet; then
                            echo "No changes to ${DEPLOY_FILE}"
                        else
                            git add "${DEPLOY_FILE}"
                            git commit -m "ci: update image to ${DOCKER_IMAGE}:${IMAGE_TAG}"
                            git push origin HEAD
                        fi
                    '''
                }
            }
        }
    }

    post {
        always {
            sh '''
                rm -rf ammax-reality-deployment
                docker rmi "${DOCKER_IMAGE}:${IMAGE_TAG}" || true
            '''
        }
        success {
            echo "Pipeline succeeded: ${DOCKER_IMAGE}:${IMAGE_TAG} pushed and ${DEPLOY_FILE} updated."
        }
        failure {
            echo "Pipeline failed for ${DOCKER_IMAGE}:${IMAGE_TAG}."
        }
    }
}
