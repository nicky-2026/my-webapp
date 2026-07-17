# 资源笔记（Resource Notes）后端需求详设

> **文档性质**：As-built（按当前 `apps/api` 实现回写）  
> **范围**：仅后端（API + MySQL/Flyway + 校验 + 错误模型 + 单元/切片测试）  
> **非范围**：前端 UI、pytest/`testcase` 自动化、鉴权、分页协议扩展  
> **关联需求草案**：`docs/sample-feature-resource-notes.md`  
> **代码包**：`com.example.api.resourcenote`  
> **服务端口**：`8080`（可用 `SERVER_PORT` 覆盖）

---

## 1. 背景与目标

### 1.1 背景

仓库已具备 Spring Boot + MySQL + Flyway 空壳与健康检查 `GET /api/health`。  
本切片在后端落地最小可演示业务：对「资源笔记」做创建、查询、列表过滤、全量更新、删除。

### 1.2 目标

| 编号 | 目标 |
|------|------|
| G-1 | 提供稳定 JSON REST API：`/api/resource-notes` |
| G-2 | 表结构由 Flyway 管理，JPA 仅 `validate`，禁止 Hibernate 隐式建表 |
| G-3 | 输入校验失败返回 400；资源不存在返回 404 |
| G-4 | 列表可按 `status` 过滤，结果条数上限 100 |
| G-5 | `apps/api` 内 MockMvc / SpringBootTest 可验证主路径 |

### 1.3 非目标

- 登录 / JWT / RBAC
- 标准分页（`page`/`size` 协议）、全文搜索、排序参数
- 文件上传、富文本、软删除
- Docker / 生产部署编排
- CORS 以外的跨域策略扩展
- 前端页面与 backend-test（pytest）交付（另任务）

---

## 2. 术语与状态

| 术语 | 说明 |
|------|------|
| Resource Note | 一条资源笔记记录 |
| ACTIVE | 活跃状态（默认） |
| ARCHIVED | 归档状态 |
| Full update (PUT) | 按请求体字段整体覆盖 title/content/status；**省略 status 时写回 ACTIVE**，不是“保持原值” |

```text
状态集合 = { ACTIVE, ARCHIVED }

创建默认：status 缺省 → ACTIVE
更新默认：status 缺省 → ACTIVE（即 ARCHIVED 省略 status 的 PUT 会变为 ACTIVE）
```

---

## 3. 数据设计

### 3.1 表 `resource_note`

Flyway：`apps/api/src/main/resources/db/migration/V2__resource_note.sql`

| 列 | 类型 | 约束 | 说明 |
|----|------|------|------|
| `id` | BIGINT | PK，AUTO_INCREMENT | 主键 |
| `title` | VARCHAR(100) | NOT NULL | 标题，业务侧 trim 后写入 |
| `content` | VARCHAR(2000) | NOT NULL，DEFAULT `''` | 正文；请求 null → 空串 |
| `status` | VARCHAR(20) | NOT NULL，DEFAULT `'ACTIVE'` | 枚举字符串：`ACTIVE` / `ARCHIVED` |
| `created_at` | TIMESTAMP | NOT NULL，DEFAULT CURRENT_TIMESTAMP | 创建时间（UTC） |
| `updated_at` | TIMESTAMP | NOT NULL，DEFAULT CURRENT_TIMESTAMP | 更新时间（UTC）；业务更新时刷新 |

```sql
CREATE TABLE IF NOT EXISTS resource_note (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    content VARCHAR(2000) NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 3.2 JPA 实体

- 实体：`ResourceNote` → 表名 `resource_note`
- `status`：`@Enumerated(EnumType.STRING)` → `ResourceNoteStatus`
- `ddl-auto`：`validate`（`application.yml`）
- 测试 profile：H2 MySQL 兼容模式 + Flyway，`ddl-auto: none`

### 3.3 枚举 `ResourceNoteStatus`

```text
ACTIVE | ARCHIVED
```

非法枚举（请求体或 query）→ 400。

---

## 4. 架构与模块

### 4.1 分层

```text
HTTP
  ResourceNoteController   (/api/resource-notes)
        │
        ▼
  ResourceNoteService      (事务、默认值、列表上限)
        │
        ▼
  ResourceNoteRepository   (Spring Data JPA)
        │
        ▼
  MySQL resource_note      (Flyway V2)

横切：
  ApiExceptionHandler      (@RestControllerAdvice → 400/404 JSON)
  HealthController         (GET /api/health，DB 探活)
```

### 4.2 源码清单

| 类型 | 类 / 文件 |
|------|-----------|
| Controller | `ResourceNoteController` |
| Service | `ResourceNoteService` |
| Repository | `ResourceNoteRepository` |
| Entity | `ResourceNote` |
| Enum | `ResourceNoteStatus` |
| DTO 入参 | `ResourceNoteRequest` |
| DTO 出参 | `ResourceNoteResponse` |
| 业务异常 | `ResourceNoteNotFoundException` |
| 异常处理 | `ApiExceptionHandler` |
| 迁移 | `V2__resource_note.sql` |
| 测试 | `ResourceNoteApiTest` |

### 4.3 运行配置（要点）

| 项 | 值 |
|----|----|
| 库（dev） | `jdbc:mysql://127.0.0.1:3306/my_webapp_dev`（可用 `DB_URL`） |
| 用户 | `DB_USER` / `DB_PASSWORD`（默认 `app`/`app`） |
| JPA | `hibernate.ddl-auto=validate`，`open-in-view=false`，时区 UTC |
| Flyway | `enabled=true`，`classpath:db/migration` |
| CORS | `http://localhost:5173`、`http://127.0.0.1:5173` |
| 列表上限 | Service 常量 `LIST_LIMIT = 100`（`PageRequest.of(0, 100)`） |

---

## 5. 接口契约

**Base path**：`/api/resource-notes`  
**Content-Type**：`application/json; charset=UTF-8`  
**鉴权**：无

### 5.1 总览

| 方法 | 路径 | 成功码 | 说明 |
|------|------|--------|------|
| GET | `/api/resource-notes` | 200 | 列表；可选 `?status=ACTIVE\|ARCHIVED`；最多 100 条 |
| GET | `/api/resource-notes/{id}` | 200 | 详情 |
| POST | `/api/resource-notes` | 201 | 创建 |
| PUT | `/api/resource-notes/{id}` | 200 | 全量更新 |
| DELETE | `/api/resource-notes/{id}` | 204 | 删除，无 body |

### 5.2 请求体 `ResourceNoteRequest`

| 字段 | 类型 | 必填 | 校验 / 行为 |
|------|------|------|-------------|
| `title` | string | 是 | `@NotBlank` + `@Size(max=100)`；空白串失败；写入前 `trim()` |
| `content` | string | 否 | `@Size(max=2000)`；null → 存 `""` |
| `status` | string enum | 否 | `ACTIVE`/`ARCHIVED`；**缺省 → ACTIVE**（创建与更新相同） |

### 5.3 响应体 `ResourceNoteResponse`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | number (long) | 主键 |
| `title` | string | 标题 |
| `content` | string | 正文 |
| `status` | string | `ACTIVE` / `ARCHIVED` |
| `createdAt` | string (ISO-8601 Instant) | 创建时间 |
| `updatedAt` | string (ISO-8601 Instant) | 更新时间 |

### 5.4 错误体

统一 JSON：

```json
{
  "status": 400,
  "message": "..."
}
```

| HTTP | 触发 |
|------|------|
| 400 | Bean Validation 失败；JSON 不可读；枚举/参数类型不匹配；其它 `IllegalArgumentException` |
| 404 | `ResourceNoteNotFoundException`（GET/PUT/DELETE 目标不存在） |
| 204 | DELETE 成功（无 body，非错误） |

Validation 消息取**第一个** field error 的 `defaultMessage`；类型/反序列化类错误消息固定为 `"Invalid request"`。

### 5.5 接口明细

#### GET `/api/resource-notes`

| 项 | 说明 |
|----|------|
| Query | `status` 可选；绑定为 `ResourceNoteStatus` |
| 成功 | `200` + `ResourceNoteResponse[]` |
| 过滤 | 无 status → `findAll` 前 100 条；有 status → `findByStatus` 前 100 条 |
| 失败 | 非法 status query → 400 |

#### GET `/api/resource-notes/{id}`

| 项 | 说明 |
|----|------|
| 成功 | `200` + 单对象 |
| 失败 | 不存在 → 404 |

#### POST `/api/resource-notes`

| 项 | 说明 |
|----|------|
| Body | `ResourceNoteRequest` |
| 成功 | `201` + 创建后对象（含 id、时间戳） |
| 默认 | content 缺省/null → `""`；status 缺省 → `ACTIVE` |
| 失败 | 校验/非法枚举 → 400 |

#### PUT `/api/resource-notes/{id}`

| 项 | 说明 |
|----|------|
| Body | 同 `ResourceNoteRequest`（仍要求 title 非空白） |
| 成功 | `200` + 更新后对象；`updatedAt` 刷新 |
| 语义 | **全量覆盖** title/content/status；status 省略 → **写 ACTIVE** |
| 失败 | 校验 400；不存在 404 |

#### DELETE `/api/resource-notes/{id}`

| 项 | 说明 |
|----|------|
| 成功 | `204 No Content` |
| 失败 | 不存在 → 404 |

### 5.6 业务规则汇总

| 编号 | 规则 |
|------|------|
| BR-001 | 创建成功返回 201，且可用 GET by id 读回 |
| BR-002 | title 为空或仅空白 → 400 |
| BR-003 | 不存在的 id 在 GET/PUT/DELETE → 404 |
| BR-004 | 列表支持 `status` 过滤；非法值 400 |
| BR-005 | 创建时 status/content 可缺省；status→ACTIVE，content→`""` |
| BR-006 | PUT 为全量语义；省略 status → ACTIVE（非保持原状态） |
| BR-007 | DELETE 成功 204，再次 GET 为 404 |
| BR-008 | title 最长 100，content 最长 2000；超长 400 |
| BR-009 | status 仅 `ACTIVE`/`ARCHIVED` |
| BR-010 | 无认证 |
| BR-011 | 列表最多返回 100 条 |

### 5.7 请求/响应示例

**创建**

```http
POST /api/resource-notes HTTP/1.1
Content-Type: application/json

{"title":"第一条笔记","content":"内容","status":"ACTIVE"}
```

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

**仅 title**

```json
{"title":"only-title"}
```

→ `content=""`，`status="ACTIVE"`，HTTP 201。

**更新并归档**

```http
PUT /api/resource-notes/1
Content-Type: application/json

{"title":"第一条笔记","content":"已归档","status":"ARCHIVED"}
```

**PUT 省略 status（从 ARCHIVED 写回 ACTIVE）**

```json
{"title":"恢复标题","content":"x"}
```

→ 响应 `status` 为 `ACTIVE`。

**删除**

```http
DELETE /api/resource-notes/1
→ 204
```

**错误**

```json
{"status":404,"message":"Resource note not found: 999"}
```

（具体 message 以实现 `ResourceNoteNotFoundException` 文案为准。）

---

## 6. 健康检查（依赖）

`GET /api/health`（`HealthController`）用于确认服务与 DB 可用：

| 字段 | 含义 |
|------|------|
| `status` | 服务状态，正常为 `UP` |
| `service` | 固定 `api` |
| `db` | `SELECT 1` 成功则为 `UP` |
| `schemaBootstrap` | 来自 `app_meta`（V1 baseline） |
| `timestamp` | 当前时间 |

backend-test / 联调前应先确认该接口可用。

---

## 7. 验收标准（后端）

| AC | 描述 | 主要验证手段 |
|----|------|----------------|
| AC-001 | 启动后 Flyway 成功建立 `resource_note` | 服务启动 + DB / 迁移日志 |
| AC-002 | 合法 POST 201 且可 GET | `ResourceNoteApiTest` + 手工 curl |
| AC-003 | title 空/空白 → 400 | 单元测试 |
| AC-004 | 不存在 id 的 GET/PUT/DELETE → 404 | 单元测试 |
| AC-005 | 列表可按 status 过滤 | 单元测试 |
| AC-007 | `./mvnw test`（api）通过 | Maven |
| AC-008 | （可选）外部 pytest 对运行中 API 通过 | 另任务 `backend-test` |

> AC-006 属前端闭环，不在本详设交付范围。

---

## 8. 验证命令

```bash
# 健康
curl -s http://127.0.0.1:8080/api/health

# 单元 / 切片测试
cd apps/api && ./mvnw test

# 手工 smoke
curl -s -X POST http://127.0.0.1:8080/api/resource-notes \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"demo\",\"content\":\"hello\"}"

curl -s http://127.0.0.1:8080/api/resource-notes
curl -s "http://127.0.0.1:8080/api/resource-notes?status=ACTIVE"

# 更新 / 删除（将 {id} 换成实际 id）
curl -s -X PUT http://127.0.0.1:8080/api/resource-notes/{id} \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"demo2\",\"content\":\"updated\",\"status\":\"ARCHIVED\"}"

curl -s -o /dev/null -w "%{http_code}\n" -X DELETE \
  http://127.0.0.1:8080/api/resource-notes/{id}
```

---

## 9. 测试设计（已实现）

类：`com.example.api.resourcenote.ResourceNoteApiTest`

| 场景 | 期望 |
|------|------|
| 合法创建 | 201 + 字段完整 + GET 可读 |
| 空/空白 title | 400 |
| title 超长 / 非法 status | 400 |
| 缺失 id 的 GET/PUT/DELETE | 404 |
| status 过滤 | ACTIVE / ARCHIVED 列表正确 |
| 更新 / 删除主路径 | 与契约一致 |

Profile：`test`（内存 H2 + Flyway）。

---

## 10. 风险与实现注意

| 项 | 说明 |
|----|------|
| PUT 省略 status | 会重置为 ACTIVE，调用方勿假设“局部更新” |
| 列表上限 100 | 无 total/page 元数据；超 100 的数据需后续扩展分页 |
| title trim | 校验在 trim 之前走 Bean Validation；仅空白在 `@NotBlank` 失败；合法 title 入库前 trim |
| 无软删除 | DELETE 物理删除 |
| 共享 dev 库 | 多进程/手工数据与自动化并行时需注意数据隔离（测试常用唯一 title） |
| 错误文案 | 400 校验文案依赖 Hibernate Validator 默认 message，契约以 status code 为准，message 可不锁死 |

---

## 11. 修订记录

| 日期 | 说明 |
|------|------|
| 2026-07-17 | 按当前 `apps/api` as-built 重新生成于 `docs/resource-notes-backend-design.md` |
