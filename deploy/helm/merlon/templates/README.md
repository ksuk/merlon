# Helm Templates

**This chart does not work yet.** There are no templates in this directory, and `helm install` deploys nothing. `values.yaml` only fixes, ahead of time, the shape of the values that future templates will read.

To run Merlon on Kubernetes today, write your own manifests around `ghcr.io/ksuk/merlon`. [Container Images](../../../../docs/operations/container-images.md) documents what the image assumes: it runs as non-root, needs no writable filesystem, listens on port 8080, and its built-in health check calls `/healthz/live` (liveness). In hand-written manifests, use `/healthz/ready` for the readinessProbe and `/healthz/live` for the livenessProbe.

## Planned files

| File | Role |
|---|---|
| `deployment.yaml` | Deployment for the API (the same image serves the UI, so the UI needs no Deployment of its own) |
| `service.yaml` | Service for each component |
| `configmap.yaml` | Application settings such as `config.yaml` |
| `secret.yaml` | Secrets such as `MERLON_JWT_SECRET`, database credentials, and `MERLON_ENCRYPTION_KEY_RING` |
| `ingress.yaml` | Ingress for external access |
| `_helpers.tpl` | Shared template helpers |
| `serviceaccount.yaml` | ServiceAccount for each component |

Migrations do not run at startup. Adding templates therefore also requires designing a Job, or an explicit operating procedure, that runs the equivalent of `make migrate` under a separate role. See [Upgrading](../../../../docs/operations/upgrade.md).

## Values

Templates will read their values from [`../values.yaml`](../values.yaml). Its comments document the defaults and their meaning.
