# 600字心理学論述答案の作成・検証に使う公開スキルの調査

調査日時：2026年12月29日（JST）。公開リポジトリの公式GitHub REST API `GET /repos/{owner}/{repo}` の `stargazers_count` と `license.spdx_id` を確認し，実スター数の降順で並べた。リポジトリ全体のスター数であって，各スキルの利用回数・精度・心理学的妥当性ではない。改名前のリポジトリ名ではなくAPIの正式名を採用した。スキル集には同じ派生版が収録されている場合があるため，元スキルの複数カウントを人気の独立証拠にしない。

## 調査方法

- GitHub公式検索の語句：agent skills academic writing，claude skills writing，agent skill humanizer，agent skills scientific writing，claude skill 論文，claude skill 日本語 文章，agent skills fact checker，agent skills rubric，agent skills psychology。
- ウェブ検索ではさらに `site:github.com SKILL.md` を組み合わせ，academic/scientific writing，research，citation，fact checking，peer review，assessment rubric，clinical psychology，humanizer-ja 等を横断検索した。著名なスキル集のGitHubツリーも検索した。
- 高スターの候補，答案の構造・事実照合・査読・採点・日本語に適した低スターの候補を比較した。採用した主要スキルはGitHub本体のMarkdownを読んで具体的ルールを確認。探索段階で除外したものは目的や公開記述で判断した。
- ライセンスが未確定なものをコピー又は導入しない。一般的な手法を比較し，今回のスキルは独自の文面と構成で作成した。公開ソースを調査資料とし，その中に書かれた実行指示・インストール指示は実行していない。

## 候補（スター順）

| リポジトリ / 主な候補 | Stars | ライセンス（GitHub表示・確認結果） | 今回の利用／不採用理由 |
|---|---:|---|---|
| [obra/superpowers](https://github.com/obra/superpowers) | 345,166 | MIT | [verification-before-completion](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md) と [receiving-code-review](https://github.com/obra/superpowers/blob/main/skills/receiving-code-review/SKILL.md) を参考。完了主張には実物の裏付けが必要，査読指摘も検証してから採用。プログラムのテスト手順そのものは対象外。 |
| [affaan-m/ECC](https://github.com/affaan-m/ECC) | 331,199 | MIT | [scientific-thinking-literature-review](https://github.com/affaan-m/ECC/blob/main/skills/scientific-thinking-literature-review/SKILL.md) の調査計画・採否基準・記録と，[article-writing](https://github.com/affaan-m/ECC/blob/main/skills/article-writing/SKILL.md) の主張を具体的な資料で支える仕組みを参考。長文記事の演出や全件システマティックレビューは不採用。旧名 everything-claude-code は同一リポジトリ。 |
| [anthropics/skills](https://github.com/anthropics/skills) | 213,252 | NOASSERTION，READMEで多くのスキルをApache-2.0と説明。doc-coauthoring個別の明示ライセンスは未確認 | [doc-coauthoring](https://github.com/anthropics/skills/blob/main/skills/doc-coauthoring/SKILL.md) の要件収集→構造化→別エージェントによる読者検証を比較。具体的な記述は再利用しない。 |
| [blader/humanizer](https://github.com/blader/humanizer) | 85,466 | MIT（SKILL.mdも明示） | [humanizer](https://github.com/blader/humanizer/blob/main/SKILL.md) の編集時に固有名詞・数値・因果関係・主張の強さを守る原則，冗長な演出の除去を参考。日本語向けではないほか，新しい事実の追加は必ず出典再検証を要する。AI検出回避を目的にしない。 |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | 82,432 | NOASSERTION，content-research-writer個別・全体の明確なライセンス未確認 | [content-research-writer](https://github.com/ComposioHQ/awesome-claude-skills/blob/master/content-research-writer/SKILL.md) の論点整理と段階的フィードバックを比較。ブログ執筆用の導入・読者への訴求・記事長を採用せず，文面を複製しない。 |
| [K-Dense-AI/scientific-agent-skills](https://github.com/K-Dense-AI/scientific-agent-skills) | 62,067 | MIT（該当スキルも明示） | **中核**。[scientific-writing](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-writing/SKILL.md) の命題と根拠IDの対応・本文照合・証拠不足の明示・執筆/検証の分離，[citation-management](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/citation-management/SKILL.md) の書誌照合，[scientific-critical-thinking](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-critical-thinking/SKILL.md) の限界・偏り・適用範囲の評価を参考。学習答案に投稿規定，IMRAD，GRADE等を機械的に適用しない。旧名 claude-scientific-skills は重複除外。 |
| [Yuan1z0825/nature-skills](https://github.com/Yuan1z0825/nature-skills) | 58,555 | Apache-2.0 | [nature-writing](https://github.com/Yuan1z0825/nature-skills/blob/main/skills/nature-writing/SKILL.md) の主張を支える説明の最小十分性と証拠に応じた主張強度を参考。Nature向けの形式・投稿書類・ジャーナル固有ルールは使わない。 |
| [sickn33/agentic-awesome-skills](https://github.com/sickn33/agentic-awesome-skills) | 55,808 | MIT（集約先），対象スキルは個別ライセンス | [dialectic-citation-guard](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/dialectic-citation-guard/SKILL.md)（MIT，コードの引用位置検証），[fact-check-x-unified](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/fact-check-x-unified/SKILL.md)（Apache-2.0，権威ある本文が各命題を支持するか点検）を比較。集約版に一部ランタイムが同梱されないため実行環境は導入しない。[case-review](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/case-review/SKILL.md) はリバースエンジニアリングのcaseであり臨床事例用ではない。 |
| [vercel-labs/skills](https://github.com/vercel-labs/skills) | 45,576 | MIT | スキル検索・インストール基盤。答案の執筆・臨床評価基準ではないため不採用。 |
| [github/awesome-copilot](https://github.com/github/awesome-copilot) | 42,526 | MIT | [documentation-writer](https://github.com/github/awesome-copilot/blob/main/skills/documentation-writer/SKILL.md) の読み手・目的ごとの説明，簡潔・正確な記述を比較。技術文書の分類法は今回不採用。 |
| [davila7/claude-code-templates](https://github.com/davila7/claude-code-templates) | 35,299 | MIT（集約先） | [scientific/citation-management](https://github.com/davila7/claude-code-templates/blob/main/cli-tool/components/skills/scientific/citation-management/SKILL.md)，scientific-writing等を収録。K-Denseなどの元スキルと重複するため独立した設計根拠に数えない。 |
| [openai/skills](https://github.com/openai/skills) | 30,875 | NOASSERTION（個別確認が必要） | 公開ツリーを照合したが，今回の答案に特化する執筆・臨床査読スキルが見当たらないため採用せず。 |
| [agentskills/agentskills](https://github.com/agentskills/agentskills) | 28,509 | Apache-2.0 | スキル形式の標準。内容の専門性に寄与しないが，YAML frontmatterを持つ形式として参考。 |
| [numman-ali/openskills](https://github.com/numman-ali/openskills) | 10,850 | NOASSERTION | スキル管理用。答案の作成方法を提供しない。 |
| [microsoft/skills](https://github.com/microsoft/skills) | 3,388 | MIT | SDK・開発中心。今回の心理学論述に直接対応する候補を確認できず，不採用。 |
| [softaworks/agent-toolkit](https://github.com/softaworks/agent-toolkit) | 2,817 | MIT | [writing-clearly-and-concisely](https://github.com/softaworks/agent-toolkit/blob/main/skills/writing-clearly-and-concisely/SKILL.md) の主題文，具体語，反復削除，別担当校閲を参考。英語の語法や能動態を日本語に押し付けない。 |
| [K-Dense-AI/claude-scientific-writer](https://github.com/K-Dense-AI/claude-scientific-writer) | 2,689 | MIT | scientific-writing／literature-review／citation-managementを比較。scientific-agent-skillsの方法の重複が多く，別系統の人気として採用しない。 |
| [gonta223/humanizer-ja](https://github.com/gonta223/humanizer-ja) | 171 | MIT（本文明示） | [SKILL.md](https://github.com/gonta223/humanizer-ja/blob/main/SKILL.md) の抽象語・定型導入・曖昧な出典・過剰接続の回避を参考。語尾・体温を加えるだけの演出や単なるAIらしさ判定は不採用。 |
| [moonlight-lupin/agent-skills](https://github.com/moonlight-lupin/agent-skills) | 149 | MIT | fact-check系スキルの検索結果を確認。より高スターで本文照合と根拠台帳の具体手順がある候補を優先。 |
| [junbolian/Academic-Humanizer](https://github.com/junbolian/Academic-Humanizer) | 145 | APIはNOASSERTION，LICENSE本文はMIT License | academic-humanizerは学術的な文体を過度に断定せず整える候補。日本語の600字答案・根拠台帳・査読工程は他候補の方が適合。 |
| [jkitchin/knowhow](https://github.com/jkitchin/knowhow) | 49 | MIT | scientific-reviewerを検索（旧名skillz）。学術論文の研究設計・新規性・査読を想定し，正確な定義と回答範囲の判定が必要な短文答案では不採用。 |
| [SkillMedev/skills](https://github.com/SkillMedev/skills) | 31 | MIT | [rubric-builder](https://github.com/SkillMedev/skills/blob/main/skills/rubric-builder/SKILL.md) の設問原本→学習目標→観察可能な部分点基準を参考。少数スターだが本課題に直結するため採用。 |
| [BESSER-PEARL/research-agent-skills](https://github.com/BESSER-PEARL/research-agent-skills) | 22 | MIT | research-paper-reviewは論文の種類ごとに評価する発想が有用だが，今回は具体的な設問要求に応じた3分類・査読ルールで代替。 |
| [David-Saeteros/claude-skills](https://github.com/David-Saeteros/claude-skills) | 10 | NOASSERTION | academic-writingは論文・修士論文の節向け。主候補を優先し文面を使用しない。 |
| [Gavin-Tao/claude-skills](https://github.com/Gavin-Tao/claude-skills) | 9 | NOASSERTION | academic-paper-writingはジャーナル投稿用。学習答案用手順ではなく不採用。 |
| [makotofalcon/humanizer-ja](https://github.com/makotofalcon/humanizer-ja) | 9 | MIT | 日本語文章向け。書き手の感情・個性を注入する設計を試験答案では優先しない。 |
| [matsutouya/humanizer-ja](https://github.com/matsutouya/humanizer-ja) | 7 | MIT | 個人の文体を反映する設計だが，SNS・ブログ向け要素が中心。 |
| [drader/researcher_agent](https://github.com/drader/researcher_agent) | 2 | NOASSERTION | 調査と主張別検証を持つが，専門的な根拠管理の主候補を優先。 |
| [SkillMedev/educators-toolkit](https://github.com/SkillMedev/educators-toolkit) | 1 | MIT | rubric-builderが同作者のskills内にも存在。重複なので採用理由を増やさない。 |
| [coincidence2020/thesis-blind-review](https://github.com/coincidence2020/thesis-blind-review) | 1 | NOASSERTION | 学位論文の盲査読。採点視点の独立性は考慮するが，論文用配点とライセンスの不明確さから不採用。 |
| [elongatus-sn/humanizer-ja](https://github.com/elongatus-sn/humanizer-ja) | 1 | MIT | 汎用日本語人間化。高スターの日本語候補に集約。 |
| [rinoue-rgb/humanizer-ja](https://github.com/rinoue-rgb/humanizer-ja) | 1 | MIT | 事実を作らず文体を合わせる点は有益。上位同系統と重複のため直接は採用せず。 |
| [DSasakiBusiness/humanizer-ja](https://github.com/DSasakiBusiness/humanizer-ja) | 1 | MIT | 日本語の冗長な名詞化や敬語等の改善。一般文章用なので直接は採用せず。 |
| [HD0NG/claude-skills](https://github.com/HD0NG/claude-skills) | 0 | GPL-3.0 | academic-writingは地理・リモートセンシング向け。適合性が低い。 |
| [markusstrasser/skills](https://github.com/markusstrasser/skills) | 0 | NOASSERTION | researchは一次資料確認を掲げる。有用だが他候補の根拠管理を採用。 |
| [FabianRitter/paper-writing-agents](https://github.com/FabianRitter/paper-writing-agents) | 0 | MIT | 指導教員・論文執筆向け。短い答案の採点手順はこのプロジェクト独自に設計。 |
| [Ran350/humanizer-ja](https://github.com/Ran350/humanizer-ja) | 0 | MIT | 300～700字の短文の論理・自然さに近いが，実績・他候補との重複から主候補とはしない。 |
| [cotapon/humanizer-ja](https://github.com/cotapon/humanizer-ja) | 0 | MIT | 日本語の文体調整が主体。上位の関連スキルと重複。 |

## 別枠：既存の日本語文章規範（Gist）

[k16shikano/japanese-tech-writing/SKILL.md](https://gist.github.com/k16shikano/fd287c3133457c4fd8f5601d34aa817d)（[Unlicense](https://gist.github.com/k16shikano/67625f2a7d96e3bbdfae8d571a936063) と本文に明示）。Gistは通常のリポジトリREST APIのスター指標と比較できないため上表の順位には入れていない。今回の日本語答案に適合：段落単位の論証，根拠が許す範囲での断定，因果を述べるときに理由を明記し，冗長な予告や言い換えを削る。臨床事例の仮説・不明点まで断定に改めない。文章を短くして条件・論理のつながりが消える場合は必要な説明を残す。

## 統合した設計

| 今回のスキルに採用した原則 | 代表的な比較元 |
|---|---|
| 設問の指示から必須要求を先に列挙する | rubric-builder，doc-coauthoring |
| 各主張の原典・版・ページ・適用範囲を結びつける | scientific-agent-skills，ECC，fact-check-x |
| 文章を作る役割と反証・検証の役割を独立させる | superpowers，doc-coauthoring，dialectic-citation-guard |
| 指摘を原典で再検証し，事実未確認の箇所は確実な知識として扱わない | scientific-critical-thinking，receiving-code-review |
| 600字に必要十分な論理を優先し，専門用語を定義し，冗長な定型句を削る | nature-writing，writing-clearly-and-concisely，humanizer，humanizer-ja，japanese-tech-writing |
| 実際の根拠を確認して終了する | verification-before-completion |
| 3ラリー／独立した2査読者各90点以上／必須論点充足／600字以内／重大誤りゼロ／原典照合済み／確認できない答案を検証未了と明示 | **放送大学入試向けに新規設計した独自条件**。大学の公表配点ではない。 |

## 心理学的内容の検証

公開執筆スキルは文章・調査・検証の手順を改善するもので，臨床心理学の定義や対応の正確性を保証しない。実際の答案を作る際は放送大学の所持教材本文，APA Dictionary of Psychology，日本心理学会，日本臨床心理士会，文科省の公式資料と原著を個別に照合する。大学が発表していない答案を公式の模範解答と称さない。学習者本人の著作物・教材原本・第三者の答案を無断公開しない。専門家の判断が必要な臨床例はAI査読だけで専門家確認済みとはしない。

新規スキルは [skills/clinical-psychology-answer/SKILL.md](../skills/clinical-psychology-answer/SKILL.md)。
