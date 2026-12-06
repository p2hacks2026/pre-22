# `!WORLD` — 開発ガイド（VSCodeでの拡張手順）

「`!`（否定・不一致）をプログラミング演算子として扱い、プレイヤー自身がコードを読んで手動で書き換えることで物語が変化するRPG」のベースプロジェクトです。

## 起動方法
```bash
npm install
npm run dev
```

テスト・ビルド確認：
```bash
npm test
npm run build
```

---

## 操作方法（ゲーム内）
- **WASD**（または矢印キー）: 移動
- **Enter**: 調べる・会話・選択肢の決定
- **E**: インベントリ＆プレイヤー変数確認
- **Space**: 開発用ノートPCを開く（※自室でPC入手後から使用可能）
- **Ctrl + Enter**（PCエディタ内）: コードをビルド＆適用

---

## VSCodeでストーリー・分岐・素材を編集する場所

ゲームロジック（`src/engine/`）とストーリー／コンテンツデータ（`src/data/`）を分離しているため、以下のファイルを編集するだけで物語やマップを増やせます。

| ファイル | 役割 |
|---|---|
| `src/types/game.ts` | `GameState` やマップ・スクリプト・エンディングの型定義 |
| `src/data/storyState.ts` | 初期状態（フラグ・プレイヤーステータス・初期所持品） |
| `src/data/scripts.ts` | PC上でプレイヤーが書き換えるスクリプト群 (`isTutorial` で目印の有無を切替) |
| `src/data/dialogues.ts` | NPC会話・選択肢・状態に応じた分岐セリフ |
| `src/data/endings.ts` | エンディング条件とエピローグ文章 |
| `src/data/items.ts` | インベントリに表示されるアイテム定義 |
| `src/data/maps/*.ts` | 文字グリッド形式のマップ・NPC・オブジェクト・ワープ配置 |
| `src/data/sprites.ts` | 仮ドット絵パレット・タイル配色 |

---

## チュートリアルと本編の切り替え（目印の有無）
`src/data/scripts.ts` の各スクリプト定義で以下を設定します：
- **チュートリアル**: `isTutorial: true`、さらに `tutorialHighlightLines: [行番号]` と `tutorialHint` を指定すると、エディタ上に `★` マークとガイド帯が表示されます。
- **本編**: `isTutorial: false` を指定すると目印が一切出なくなり、プレイヤー自身がコードを読んで記号を書き換える仕様になります。

---

## 新しいマップ／分岐／エンディングの追加例
1. `src/types/game.ts` の `GameState` に新しいフラグを追加し、`src/data/storyState.ts` に初期値を設定します。
2. `src/data/maps/` に新しいマップファイルを作り、`src/data/maps/index.ts` に登録します。
3. `src/data/scripts.ts` に新しい `EditableScriptDefinition` を追加し、`unlockedWhen` で解放条件を指定します。
4. `src/data/endings.ts` の `ENDINGS` 配列に新しい結末条件を追加します（配列の上から順に評価されます）。
