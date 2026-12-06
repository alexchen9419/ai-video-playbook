# AGENTS.md

這個 repo 是一個 Agent Skill（[agentskills.io](https://agentskills.io) 格式）：**照 [SKILL.md](SKILL.md) 做**。

- 使用者要做影片、寫分鏡表、配旁白、上字幕、組裝或驗收影片時，讀 SKILL.md，再依需要讀 01～07 章（科普影片看 06，火柴人看 07）。
- 不支援 skill 的 AI（ChatGPT、網頁版 Gemini 等）：把 SKILL.md 全文貼進對話或系統提示，並讓它能執行這個 repo 的 `工具/` 腳本。
- 修改這個 repo 本身時：工具改了要用 `範例/UVa10327/project.json` 重跑 `make_anim.py`、`assemble.py`、`qa.py` 確認 PASS；SKILL.md 的 frontmatter `name` 必須維持 `ai-video-playbook`（與安裝資料夾同名）。
