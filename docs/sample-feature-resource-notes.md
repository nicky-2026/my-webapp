# 示例需求：资源笔记（Resource Notes）

面向 `my-webapp` 的第一条全栈切片。范围小、可验证，覆盖：

1. 后端 API + MySQL + Flyway  
2. React 列表/新建页  
3. `taskKind: backend-test` 接口自动化  

**不要**把前后端和 backend-test 塞进同一个 loop-agent 任务。

---

## 背景

本地已有 Spring Boot + React + MySQL 空壳与 `/api/health`。  
需要一个最小可演示的业务：用户可以创建、查看、更新、删除「资源笔记」。

## 目标用户

本地开发者自测 / 演示。

## 范围（In Scope）

### 数据模型 `resource_note`

| 字段 | 类型 | 约束 |
|------|------|------|
| id | BIGINT | PK，自增 |
| title | VARCHAR(100) | 非空 |
| content | VARCHAR(2000) | 可空，默认空串 |
| status | VARCHAR(20) | `ACTIVE` / `ARCHIVED`，默认 `ACTIVE` |
| created_at | TIMESTAMP | 创建时写入 |
| updated_at | TIMESTAMP | 更新时刷新 |

### 后端 REST（前缀 `/api`）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/resource-notes` | 列表；可选 `?status=ACTIVE\|ARCHIVED` |
| GET | `/api/resource-notes/{id}` | 详情；不存在 404 |
| POST | `/api/resource-notes` | 创建；body: `{title, content?, status?}` |
| PUT | `/api/resource-notes/{id}` | 全量更新 title/content/status |
| DELETE | `/api/resource-notes/{id}` | 删除；不存在 404 |

约定：

- JSON；UTF-8  
- 校验失败 400（title 空、超长、非法 status）  
- 成功创建 201，body 含 id  
- CORS 允许 `http://localhost:5173` / `http://127.0.0.1:5173`  
- 表结构用 **Flyway** 新迁移（如 `V2__resource_note.sql`）  
- JPA `ddl-auto=validate`，禁止靠 Hibernate 随便建表  
- 单元/切片测试：`apps/api` 下 MockMvc 或 `@SpringBootTest` + test profile  

### 前端（React）

- 页面：`资源笔记` 列表  
- 展示：title、status、updated_at  
- 操作：新建（对话框或表单）、编辑、删除、按 status 筛选  
- 请求走 Vite 代理 `/api/**` → `8080`  
- 后端未就绪时允许 Mock；收尾若未真实联调，须标明 `Real integration: pending`  

### 后端接口测试（pytest / testcase）

- 对真实运行的 API（`http://127.0.0.1:8080`）做 CRUD 与校验用例  
- 用例 ID 使用 `BE-` 前缀  
- 只写 `testcase/**`，不改生产代码  

## 非目标（Out of Scope）

- 登录 / JWT / 权限  
- 分页以外的复杂搜索（本切片可不做分页，列表上限可简单限制 100）  
- 文件上传、富文本  
- Docker / 生产部署  
- 管理后台多页路由体系（单页足够）  

## 验收标准

- **AC-001** 服务启动后 Flyway 成功创建 `resource_note` 表  
- **AC-002** `POST /api/resource-notes` 合法 body 返回 201 且可被 GET 查到  
- **AC-003** title 为空返回 400  
- **AC-004** 不存在的 id GET/PUT/DELETE 返回 404  
- **AC-005** 列表支持按 status 过滤  
- **AC-006** 前端可完成：新建 → 列表可见 → 编辑 → 删除  
- **AC-007** `mvn test`（api）通过  
- **AC-008** `backend-test` 生成的 pytest 对运行中 API 执行通过  

## 验证命令（实现时写入任务源）

```bash
# MySQL + API 已启动前提下
curl -s http://127.0.0.1:8080/api/health
cd apps/api && ./mvnw test
# 手工 smoke
curl -s -X POST http://127.0.0.1:8080/api/resource-notes \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"demo\",\"content\":\"hello\"}"
curl -s http://127.0.0.1:8080/api/resource-notes
cd apps/web && npm run build
# backend-test 任务内：
# pytest testcase/
```

## 推荐任务拆分（3 个 task，不要合并）

| 顺序 | task-id 建议 | taskKind | 内容 |
|------|--------------|----------|------|
| 1 | `be-resource-notes` | `standard` | API + Flyway + JUnit |
| 2 | `fe-resource-notes` | `frontend-implementation` | React 页 |
| 3 | `be-resource-notes-test` | `backend-test` | pytest 接口测 |

后端就绪后若前端曾用 Mock，可再开：

| 4 | `fe-resource-notes-real-api-verify` | `standard` | 关 Mock，真实联调 |

---

## 接口示例

### 创建

```http
POST /api/resource-notes
Content-Type: application/json

{"title":"第一条笔记","content":"内容","status":"ACTIVE"}
```

### 响应 201

```json
{
  "id": 1,
  "title": "第一条笔记",
  "content": "内容",
  "status": "ACTIVE",
  "createdAt": "2026-07-17T08:00:00Z",
  "updatedAt": "2026-07-17T08:00:00Z"
}
```
