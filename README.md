# Pedidos Veloz – Loja Veloz

Plataforma de pedidos baseada em microsserviços com Docker Compose (dev) e Kubernetes (produção).

## Arquitetura

```
[Cliente] → [API Gateway :3000]
                ├── /pedidos    → [Serviço Pedidos :3001]  → PostgreSQL
                ├── /pagamentos → [Serviço Pagamentos :3002] → Gateway externo
                └── /estoque    → [Serviço Estoque :3003]  → PostgreSQL

Mensageria (eventos assíncronos):
  Pedidos → RabbitMQ (pedido.criado) → Pagamentos / Estoque
```

## Pré-requisitos

- Docker >= 24 e Docker Compose v2
- Node.js 20 (para desenvolvimento local sem Docker)
- kubectl (para interagir com K8s)
- Terraform >= 1.6 (para provisionar infra)

## 🚀 Início rápido (ambiente local)

```bash
# 1. Clone o repositório
git clone https://github.com/loja-veloz/pedidos-veloz.git
cd pedidos-veloz

# 2. Configure variáveis de ambiente
cp .env.example .env

# 3. Suba todos os serviços com um único comando
docker compose up --build

# 4. Acesse a API
curl http://localhost:3000/health
```

## Estrutura do projeto

```
.
├── services/
│   ├── api-gateway/       # Proxy reverso HTTP
│   ├── pedidos/           # CRUD de pedidos + publicação de eventos
│   ├── pagamentos/        # Consumer de eventos + integração gateway
│   └── estoque/           # Reserva de itens via eventos
├── k8s/
│   └── base/              # Manifests Kubernetes (Deployments, Services, HPA)
├── terraform/             # IaC – VPC, EKS, RDS (AWS)
├── observability/         # Prometheus ServiceMonitor + Jaeger
├── .github/workflows/     # Pipeline CI/CD (GitHub Actions)
└── docker-compose.yml     # Ambiente local
```

## CI/CD

O pipeline `.github/workflows/ci-cd.yml` executa na branch `main`:

1. **Lint + Testes** (matriz por serviço)
2. **Build & Push** de imagens para GHCR com tag SHA + `latest`
3. **Scan** de vulnerabilidades com Trivy
4. **Deploy** no cluster Kubernetes com rolling update

Secrets necessários no repositório GitHub:
| Secret | Descrição |
|---|---|
| `KUBECONFIG` | kubeconfig do cluster de produção |
| `DATABASE_URL` | URL de conexão PostgreSQL |
| `RABBITMQ_URL` | URL AMQP do RabbitMQ |
| `PAYMENT_GATEWAY_KEY` | Chave da API do gateway de pagamentos |

## Kubernetes

```bash
# Apply de todos os manifestos
kubectl apply -f k8s/base/

# Verificar status
kubectl get all -n loja-veloz

# Ver HPA em ação
kubectl get hpa -n loja-veloz
```

## Terraform

```bash
cd terraform
terraform init
terraform plan -var="environment=prod" -var="db_username=lojaveloz" -var="db_password=SENHA"
terraform apply
```

## Observabilidade

| Ferramenta | Porta | Propósito |
|---|---|---|
| RabbitMQ Management | 15672 | Monitorar filas |
| Prometheus | 9090 | Métricas |
| Grafana | 3100 | Dashboards |
| Jaeger | 16686 | Tracing distribuído |

## Vídeo Pitch

🎥 <a href="https://youtu.be/yck9j1RPGD8" target="_blank">Vídeo pitch youtube</a>

## Referências

- [Documentação Kubernetes](https://kubernetes.io/docs)
- [Docker – Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)
- [12-Factor App](https://12factor.net)
- [OpenTelemetry](https://opentelemetry.io/docs/)
- [GitHub Actions](https://docs.github.com/en/actions)
- [Terraform AWS EKS Module](https://registry.terraform.io/modules/terraform-aws-modules/eks/aws)
