# my-webapp

本地全栈空壳：**React (Vite + TypeScript) + Spring Boot 4 + MySQL 8**。  
用于配合 `loop-agent` 做业务切片开发与测试，而不是完整业务实现。

## 技术栈

| 层 | 选型 |
|----|------|
| 前端 | React + Vite + TypeScript（`apps/web`，端口 5173） |
| 后端 | Spring Boot + JPA + Flyway + Actuator（`apps/api`，端口 8080） |
| 数据库 | MySQL 8.4 本地实例（**无 Docker**） |
| 控制器 | `@tea-agent/loop-agent`（全局安装，不要用源码 link） |

## 目录

```text
my-webapp/
  apps/api/          Spring Boot
  apps/web/          React
  scripts/           MySQL 启停脚本
  testcase/          loop-agent backend-test (pytest) 预留
  docs/first-tasks.md
  .env.example
```

## 本机前提

已在落地时安装/初始化：

- Microsoft OpenJDK 21
- MySQL Server 8.4（程序目录）
- 本地数据目录：`D:/mysql-dev-data/`（`my.ini` + `data/`）
- 库：`my_webapp_dev` / `my_webapp_test`
- 用户：`app` / `app`（仅本地开发）

Node.js 已具备。Maven 使用 `apps/api/mvnw`，无需全局 Maven。

## 日常启动

### 1) MySQL

PowerShell：

```powershell
powershell -ExecutionPolicy Bypass -File D:\my-webapp\scripts\mysql-start.ps1
```

Git Bash：

```bash
bash scripts/mysql-start.sh
```

停止：

```powershell
powershell -ExecutionPolicy Bypass -File D:\my-webapp\scripts\mysql-stop.ps1
```

### 2) 后端

```bash
export JAVA_HOME="/c/Program Files/Microsoft/jdk-21.0.11.10-hotspot"
export PATH="$JAVA_HOME/bin:$PATH"
cd apps/api
./mvnw spring-boot:run
```

Windows CMD：

```bat
set JAVA_HOME=C:\Program Files\Microsoft\jdk-21.0.11.10-hotspot
cd apps\api
mvnw.cmd spring-boot:run
```

健康检查：

```bash
curl http://127.0.0.1:8080/api/health
```

期望 JSON 含 `"status":"UP"` 与 `"db":"UP"`。

### 3) 前端

```bash
cd apps/web
npm install
npm run dev
```

浏览器打开 http://127.0.0.1:5173 。页面会请求 `/api/health`（Vite 代理到 8080）。

## 验证命令

```bash
# 治理 quick / standard / full
bash scripts/check-repo.sh
bash scripts/ci-governance.sh
bash scripts/ci.sh

# 项目测试（apps/web lint+build + apps/api mvnw test）
bash scripts/ci-tests.sh

# API 单元/上下文测试（H2 + Flyway，不依赖本机 MySQL）
cd apps/api && ./mvnw test

# 前端 lint + 构建
cd apps/web && npm run lint && npm run build

# 真实链路 smoke（需 MySQL + API 已启动）
curl http://127.0.0.1:8080/api/health
```

验证矩阵见 `ai_workspace/loop-agent/verification-matrix.md`。

## 环境变量

见 `.env.example`。默认：

- JDBC：`jdbc:mysql://127.0.0.1:3306/my_webapp_dev?...`
- 用户/密码：`app` / `app`
- 端口：`8080`

## loop-agent（本机使用本地源码，不走 npm registry）

当前环境已把全局 `loop-agent` **链接到** `D:/loop-agent` 源码目录（未发布的最新代码）：

```bash
# 在源码仓构建（改 CLI/runtime 后必须 rebuild，命令跑的是 dist/）
cd D:/loop-agent
npm install
npm run build

# 全局安装本地路径（symlink，不是复制一份旧包）
npm install -g D:/loop-agent

# 确认
npm list -g @tea-agent/loop-agent --depth=0
# 期望：@tea-agent/loop-agent@0.12.0 -> ...\D:\loop-agent
loop-agent --version
agent-worker --help
```

在业务仓初始化：

```bash
cd D:/my-webapp
loop-agent init --repo-root . --profile full --merge
loop-agent init doctor --repo-root .
loop-agent inspect --repo-root .
```

注意：

- 业务仓 `my-webapp` 用本地源码控制器是预期做法（最新代码未上传）。
- 改 `D:/loop-agent/src/**` 后先 `npm run build`，再跑任务；否则仍可能用旧 `dist/`。
- 一次长任务进行中不要中途换控制器安装方式；版本用 `npm list -g @tea-agent/loop-agent --depth=0` 记录。
- 若以后要改回已发布包：`npm install -g @tea-agent/loop-agent@<version>`。

第一个业务任务拆分见 `docs/first-tasks.md`。

约定：

- 后端实现任务：改 `apps/api/**`，JUnit 在 `apps/api/src/test`
- 前端任务：`taskKind: frontend-implementation`，改 `apps/web/**`
- 接口验收：`taskKind: backend-test`，写 `testcase/**`（pytest），**不要**用 `--profile backend-test`

## MySQL 说明（无 Docker）

| 项 | 值 |
|----|----|
| 安装 | `C:\Program Files\MySQL\MySQL Server 8.4` |
| 配置 | `D:\mysql-dev-data\my.ini` |
| 数据 | `D:\mysql-dev-data\data` |
| 日志 | `D:\mysql-dev-data\mysqld.log` |
| root | 本地初始化为**空密码**（仅开发机；勿用于生产） |
| app | 密码 `app`，权限限 `my_webapp_dev` / `my_webapp_test` |

若重装系统或数据损坏：删除 `D:\mysql-dev-data\data` 后按 README 运维说明重新 `mysqld --initialize-insecure` 并重建用户（见下方）。

### 重建开发库（可选）

```bash
export PATH="/c/Program Files/MySQL/MySQL Server 8.4/bin:$PATH"
# 确保 mysqld 已启动
mysql --defaults-file="D:/mysql-dev-data/my.ini" -uroot <<'SQL'
CREATE DATABASE IF NOT EXISTS my_webapp_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS my_webapp_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'app'@'localhost' IDENTIFIED BY 'app';
CREATE USER IF NOT EXISTS 'app'@'127.0.0.1' IDENTIFIED BY 'app';
GRANT ALL PRIVILEGES ON my_webapp_dev.* TO 'app'@'localhost';
GRANT ALL PRIVILEGES ON my_webapp_dev.* TO 'app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON my_webapp_test.* TO 'app'@'localhost';
GRANT ALL PRIVILEGES ON my_webapp_test.* TO 'app'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL
```

## 非目标（当前脚手架）

- 完整业务 CRUD / 登录鉴权
- 生产部署与 HTTPS
- Docker Compose（本机明确无 Docker）
- 在 loop-agent 源码仓内开发业务

<!-- LOOP_AGENT_INIT_START -->
## loop-agent 治理

本仓库已初始化为 `my-webapp` 的 loop-agent harness 项目。loop-agent 负责 Agent DAG 生成、校验、执行与收口，并保留运行态事实。下面的内容是 deterministic CLI 生成的保守入口；目标项目的具体语义（技术栈、模块、运行命令、验证命令）应由初始化模型根据实际文件补全。

### 项目入口

- `README.md`（本文件）：人类首次进入项目和 agent 开工的首入口，应同时覆盖项目概览与开发/验证入口。
- `harness.json`：loop-agent entrypoints、验证命令与 adapter 设置。
- `AGENTS.md`：agent 在本仓库的工作协议。
- `ai_workspace/loop-agent/README.md` - 治理文档索引（含原则、工作流、验证矩阵与方法论）

### 开发与验证入口

开发、测试和门禁命令（按目标项目实际技术栈补全；下面是 loop-agent 治理脚本）：

```bash
bash scripts/check-repo.sh
bash scripts/ci-governance.sh
bash scripts/ci-tests.sh
bash scripts/ci.sh
loop-agent inspect
loop-agent doctor
loop-agent docs audit
```

`scripts/ci-tests.sh` 必须反映目标项目真实语言和工具链。初始化生成版本会保守探测常见入口；当已知项目专属命令时，应按目标项目实际情况适配，并在 verification-matrix.md 中同步登记。

### loop-agent 工作流入口

默认使用 Agent DAG 作为实现工作流：

```bash
loop-agent new-task <task-id> "任务标题"
# write .harness/tasks/<task-id>/source/需求.md
# write .harness/tasks/<task-id>/source/执行约束.md
loop-agent dag run-task <task-id> --profile auto --strict-models --output <temp-dir>/<task-id>-dag.json
loop-agent dag validate --dag <temp-dir>/<task-id>-dag.json --strict-models --strict-governance
loop-agent run-dag --dag <temp-dir>/<task-id>-dag.json --cwd .
```

详细工作流见 `ai_workspace/loop-agent/feature-workflow.md`；验证矩阵见 `ai_workspace/loop-agent/verification-matrix.md`。任务 source 是必需项：`source/需求.md` 写目标、范围、非目标、验收标准和相关链接，`source/执行约束.md` 写允许路径、禁止路径、受保护变更、不变量、预期验证和失败条件。

执行后使用 `loop-agent dag report --run-id <run-id> --markdown` 和 `loop-agent dag doctor --run-id <run-id> --markdown` 读取事实与诊断失败。失败 run 不做成功式 closeout；使用 `loop-agent dag closeout-draft --run-id <run-id>` 生成 failure handoff。

### 文档导航

- `ai_workspace/loop-agent/README.md` - 治理文档索引（含原则、工作流、验证矩阵与方法论）
- `ai_workspace/loop-agent/development-principles.md` - 仓库开发原则
- `ai_workspace/loop-agent/architecture/runtime-boundaries.md` - runtime 层边界与依赖方向
- `ai_workspace/loop-agent/feature-workflow.md` - 有边界的功能工作流
- `ai_workspace/loop-agent/verification-matrix.md` - 治理与项目专属验证命令
- `ai_workspace/loop-agent/loop-agent-harness.md` - 目标项目如何使用 loop-agent
- `AGENTS.md` - agent 工作协议
- `harness.json` - loop-agent 入口与验证命令配置

Windows 上运行 `scripts/*.sh` 时使用 Git Bash 或兼容 Bash。实际文件操作使用平台原生路径；`/` 仅用于稳定仓库引用、Markdown/JSON 证据引用和 glob 约定。
<!-- LOOP_AGENT_INIT_END -->
