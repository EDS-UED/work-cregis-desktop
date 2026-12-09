# Git 分支与协作（work-cregis-desktop · eds-desktop）

真源细则在 [`.cursor/rules/work.mdc`](../.cursor/rules/work.mdc) §2.4 / §2.4.1。本文供人工 onboarding；**无 EAS**，对外预览为 **GitHub Pages**（`main` push 触发）。

## 1. 双仓库

| 仓库 | 远程 | 角色 |
|------|------|------|
| work-cregis-desktop | `EDS-UED/work-cregis-desktop` | Desktop 业务 |
| eds-desktop | `EDS-UED/eds-desktop`（本地 `../eds-desktop`） | 设计系统 |

日常开发在业务仓 **yang**；**main** 为存档 / 定版本 / Pages 集成线，**不在 main 上日常改码**。常态下 **yang 比 main 新**。

### main 存档线（叠历史 · 勿再覆盖）

- **起点**：`040fda7`「3.10.0：Stellar…」为 **orphan 单提交**，表示从该点起采用「整树快照」存档（与 `yang` 日常 commit 线无关）。
- **此后每次 yang → main**：在 **当前 `main` HEAD 上再提交一笔**，树内容 = 当时 `yang` 快照 + 更新 `deploy-pages.yml` eds pin；**禁**再用无父提交的 orphan **覆盖**整条 `main`。
- **实现**：`git checkout yang` → 改 pin → `git write-tree` → `git commit-tree <tree> -p <main-tip> -m "…"` → `git branch -f main <new>` → push `main`（与 `yang` 禁止 `git merge` 无关历史）。

合并上 **main** 时顺序：**先 eds-desktop `main`，后 work-cregis-desktop `main`**。Pages workflow 中 eds 的 `ref` pin 须等于 **远程 eds-desktop `main` HEAD**（`scripts/verify-pages-eds-pin.mjs`）。

## 2. 三分支

```
jojo ── PR（≥1 Approve）──► yang（维护者工作台）
                               │
                    维护者「合并」 ▼
                              main（存档 + Pages）
```

| 分支 | 谁 | 说明 |
|------|-----|------|
| **yang** | 维护者（yang）工作台 | 可直推 `origin/yang`（ruleset bypass） |
| **jojo** | 同事 | 只推 `origin/jojo`；合入 **yang** 仅经 PR |
| **main** | 集成线 | 仅维护者 **yang → main** |

### 本地初次切换

```bash
git fetch origin
git checkout yang && git pull origin yang   # 维护者
git checkout jojo && git pull origin jojo     # 同事
```

## 3. GitHub Rulesets（与 Mobile 同权限模型）

在 **work-cregis-desktop** 与 **eds-desktop** 各配置三条（名称建议一致）：

| Ruleset | 分支 | 要点 |
|---------|------|------|
| **main** | `main` | 禁删 / 禁 force / 禁直 push；须 PR；required check：**Deploy to GitHub Pages**；Bypass merge：**theyangsong** |
| **work-yang** | `yang` | 同上保护；**theyangsong** bypass 直推 yang |
| **work-jojo** | `jojo` | 禁删 / 禁 force；**lulujj123**、**theyangsong** 可推 jojo |

PR 习惯：

- **jojo → yang**：至少 **1 Approve**（维护者审）后 merge。
- **yang → main**：**0 review**；维护者 merge；等 **Pages CI** 绿。

Ruleset 已配置（2026-12-08）：`work-main`、`work-yang`、`work-jojo`（业务仓与 eds-desktop 各一套）。`work-jojo` bypass：**theyangsong**、**lulujj123**。说明见 `scripts/github-rulesets/README.md`。

## 4. Agent 关键词

| 用户说 | 含义 |
|--------|------|
| **提交** | 全量 commit、工作区干净、**不 push** |
| **拉取** | `fetch` + `pull` 对齐分支；**≠ 同步** |
| **同步** | eds build + `pnpm install` + 重启 dev（§2.1）；**≠ git pull** |
| **合并** | **仅维护者**：yang → main，再 **双仓 push `main`** |
| **推 / 推送** | 双仓干净前提下 **push**（常见备份 `yang`） |

默认：未说以上关键词 → **不 commit / push / merge PR**。

## 5. Pages

- Workflow：`.github/workflows/deploy-pages.yml`
- 触发：`push` 到 **`main`** / **`yang`** 或 `workflow_dispatch`（同一 Pages URL，**后完成 deploy 的分支覆盖**）
- **Environment `github-pages`**：Deployment branches 必须同时允许 **`main`** 与 **`yang`**。仅 `main` 时 yang 会出现 build 绿、deploy 红（无 job steps）。
- **Concurrency**：`pages-${{ github.ref_name }}`，避免 main/yang 互相 `cancel-in-progress` 截断 deploy。
- `main` 自 `040fda7` 起为 **叠层存档**（非每次 orphan 覆盖）；`yang`「开始新的工作流」与 `main` 线独立。Pages 按触发 ref 的当前树构建。
- 本地验 UI：`pnpm dev`（4173）；**禁**用 4174 当日常门禁
- 仓库 API 自检（维护者）：
  ```bash
  gh api repos/EDS-UED/work-cregis-desktop/environments/github-pages/deployment-branch-policies
  # 应同时含 name=main 与 name=yang
  ```

## 6. 合并 / 推前校验

```bash
pnpm typecheck
node scripts/verify-user-created-data.mjs
# 其他见 work.mdc §9
node scripts/verify-pages-eds-pin.mjs   # 更新 pin 后
```