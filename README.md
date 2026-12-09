# 机械制造基础复习手册 · Manufacturing Fundamentals

用三条任务型路径串联力学性能、晶体结构、Fe-C 相图、热处理、铸造、压力加工和焊接。正文以两份净化版 Word 讲义为依据，涵盖 11 章、57 个小节、94 幅资料图、9 幅教学示意、3 套工艺演示、36 道课后原题和 44 道判分自测。每章有独立学习导引、典型例题、易错辨析和达标回顾。

## 本地预览

在项目目录运行 Python 标准库自带的服务器。

```sh
python -m http.server 8000
```

打开 [本地预览](http://localhost:8000/)。在 Windows 上也可使用 `py -m http.server 8000`。任意静态文件服务器均可直接托管此目录。无网络时，可以双击本地副本中的 `index.html` 阅读、搜索和使用演示。各浏览器对 `file:` 地址的本地存储行为有差异，需要可靠保存进度时使用本地服务器。

要预演 GitHub Pages 子路径，在此项目的上一级目录启动服务器，再访问 `http://localhost:8000/mechanical-review/`。可以点开 `#k-4-2` 等锚点后刷新，确认当前位置和资源路径可恢复。

## 部署到 GitHub Pages

1. 把本目录中的文件放到目标仓库根目录，包括隐藏文件 `.nojekyll`、`.github/workflows/pages.yml`。
2. 在仓库 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
3. 推送到 `main` 触发 **Deploy study manual to GitHub Pages**，或在 **Actions** 中从 `main` 手动运行工作流。部署作业的 `github-pages` 环境会显示发布地址。
4. 成功后从仓库的 Pages 设置打开站点。工作流默认使用 `main`，如主分支名不同，同步改工作流的分支名和仓库的部署环境配置。

工作流仅打包静态文件，使用 GitHub 官方 Pages 动作部署，无编译或依赖安装步骤。站内路径均相对于所在项目目录，章节和知识点采用 Hash 导航。

## 文件结构

| 路径 | 用途 |
| --- | --- |
| `index.html` | 站点入口、导航、搜索、打印选项 |
| `css/site.css` | 布局、工程图视觉、响应式及打印样式 |
| `js/chapters.js` | 章节、正文、表格、插图、校读备注与双语小结 |
| `js/practice.js` | 课后原题、原答、题图及对应知识点 |
| `js/study.js` | 学习路径、速查表、补充对照和可判分自测题 |
| `js/review-plan.js` | 章节学习导引、跨章任务、核心图指引及疑点原文索引 |
| `js/extra-checks.js` | 按章补充的读图、应用、工艺选择、缺陷诊断与综合计算题 |
| `js/graphics.js` | 教学 SVG 与三套逐步演示 |
| `js/site.js` | 视图渲染、搜索、判分、进度、打印 |
| `assets/source/` | 从两份资料直接提取的 94 幅原图 |
| `.github/workflows/pages.yml` | GitHub Pages 自动部署 |

## 增补内容

- **增加章节**时，在 `js/chapters.js` 添加稳定的章节和小节 ID，在 `js/review-plan.js` 的 `chapterPlans` 按相同顺序补充导引、例题及易错点，再把章节序号加进 `js/study.js` 的 `learningPaths`。小节正文沿用 `p`、`term`、`list`、`table`、`figure` 结构。
- **增加练习**时，在 `js/practice.js` 填写原题、答案行、题图与对应小节 `point`。在 `js/extra-checks.js` 的 `extraChecks` 加入自测，填写唯一 `id`、`point`、题型、题干及解析 `expl`。选项题填 `choices` 与从 0 开始的 `answer`，数值题填 `value`、`tolerance` 和 `unit`。来自练习的题可用 `from` 链回原题。搜索收录题干和知识点名称。
- **增加图示与对照**时，把原图保存在 `assets/source/`，在 `coreFigures` 中填写读图指引即可让核心原图直接显示。新增 SVG 则采用 `js/graphics.js` 的结构。疑点原文使用 `suspectReview` 或 `suspectPractice` 标记，补充对照可采用 `studySupplements`。

## 学习记录与打印

学习记录只保存在当前浏览器的 `localStorage`，每个站点路径独立。网站兼容上一版的已读章节、最近作答和错题标记。章末的「已读」记录阅读进度，达标要求是本章各题的最后一次作答均正确。正确率按已作答题目的最近结果计算。完成阅读后，「继续复习」选择后一未读章节，全部已读后进入错题或综合练习。

练习进入新一轮或刷新时从空白作答开始。每道题可重新作答，错题也能整组重练。新作答只会追加历史并更新该题的最近结果。首页的「清除并重新开始」会先请求确认。

导航栏的「打印」针对当前页面或章，包括当前自测筛选结果。可以勾选附答案与解析。讲义保留资料中文内容、英文栏目标题、英文小结及中英速查术语，打印工艺演示时附有静态工艺图和完整的步骤说明。使用「另存为 PDF」即可带走所需章节。

资料来源为《机械制造基础-复习资料-净化版.docx》和《机械制造基础-课后练习-净化版.docx》。网站的「资料与校读说明」提供差异索引。

