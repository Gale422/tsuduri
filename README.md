# つづり（tsuduri）

つづりは、TRPG のキャラクターシートを作って保存する Web サイトです。
作ったシートは、アドレスを送ってほかの人に見せたり、ユドナリウムやココフォリアのコマにしたりできます。

Cloudflare の無料プランで動くように作ってあるので、自分のサイトとして置けます。

## 対応しているゲーム

- 武装伝奇RPG 神我狩

次のゲームは作成中です。

- サタスペ
- クトゥルフ(6版)

個人が作った非公式のサイトで、ゲームの権利者とは関係がありません。

## できること

- 入力した値から判定の達成値や戦闘値や所持金を自動で計算する
- シートをアドレスで見せる
  - 閲覧にはログインが要らない
  - 内容の全部か一部を伏せられる
- 保存するたびに前の版を残して後から見たり戻したりできる
- キャラクター画像を付けられる
- 太字や表や折り畳みなどの書式を使える
- 次の形式で出力できる
  - ユドナリウム用コマデータ
  - ココフォリア用コマデータ
  - テキスト
  - JSON
  - HTML
  - 上の全部を入れた ZIP

## 手元で動かす

[Node.js](https://nodejs.org/) の 24 か 26 以上が要ります。

```bash
git clone https://github.com/Gale422/tsuduri.git
cd tsuduri
npm install
cp -r game-data.example game-data
npm run dev
```

1. データベースの表を作るかを聞かれたら `y` を入れる
2. ブラウザで <http://localhost:5173/> を開く
3. 「ログイン」の画面でアカウントを作る
   - ID を `admin` にしたアカウントは管理者になる

保存したシートは、手元のフォルダ `.cloudflare/` に残ります。

## ゲームのデータを入れる

本に載っているデータは著作物なので、このリポジトリには入っていません。
`game-data.example/` は中身が空の見本で、写したままでもシートを作れます。

- 空の間は次のものが出ない
  - 種族と称号の候補
    - 名前と値は手で書ける
  - 探索者セット
  - 潜在特性
- 持っている本を見て `game-data/` のファイルに書き足すと出るようになる
  - 書き方の例はそれぞれのファイルにある
- `game-data/` は git の記録に入らない

データを入れたサイトを公開する時は、ゲームの権利者の決まりに従ってください。

## 自分の Cloudflare にデプロイする

[Cloudflare](https://www.cloudflare.com/) のアカウントが要ります。
先に「手元で動かす」の `cp` の行までを済ませてください。

### 1. サイトのアドレスを決める

サイトのアドレスは `https://tsuduri.〇〇.workers.dev` になります。
`〇〇` は、Cloudflare のアカウントに 1 つだけ付ける名前です。

1. [Workers の画面](https://dash.cloudflare.com/?to=/:account/workers-and-pages) を開く
2. 「Your subdomain」に出ている `〇〇.workers.dev` を控える
   - 名前は「Change」で変えられる

### 2. 人間かどうかの確かめを登録する

アカウントを大量に作られるのを防ぐために、Cloudflare の Turnstile を使います。

1. [Turnstile の画面](https://dash.cloudflare.com/?to=/:account/turnstile) で「ウィジェットを追加」を押す
2. 次のとおりに入れて「作成」を押す
   - 「ウィジェット名」は `tsuduri`
   - 「ホスト名」は `tsuduri.〇〇.workers.dev`
   - 「ウィジェット モード」は「管理」
3. `tsuduri` のフォルダに `.env.secrets` というファイルを作って出てきた 2 つの鍵を書く

```ini
TURNSTILE_SITE_KEY="sitekey の値"
TURNSTILE_SECRET_KEY="secret key の値"
ADMIN_IDS="-"
```

`.env.secrets` は git の記録に入りません。鍵をほかの人に見せないでください。

### 3. データベースを作る

```bash
npx cf auth login
npx cf d1 create --name tsuduri --primary-location-hint apac
```

1. ログインの画面が出たら許可する
   - 「Sensitive scopes」はオフのままでよい
2. 2 つ目の命令で出てきた `uuid` の値を `cloudflare.config.ts` の `published` の `id` に書く
3. 次の命令の `データベースのID` を `uuid` の値に替えて表を作る

```bash
npx cf d1 migrations apply データベースのID --dir migrations
```

### 4. デプロイする

```bash
npx cf deploy --secrets-file .env.secrets
```

`https://tsuduri.〇〇.workers.dev` を開くとサイトが出ます。デプロイした直後の 1 分ほどは開けないことがあります。

### 5. 自分を管理者にする

管理者は、どのシートも編集と削除ができます。

1. デプロイしたサイトで自分のアカウントを作る
2. `.env.secrets` の `ADMIN_IDS` を自分の ID に書き換える
   - 2 人以上なら空白を入れずに `,` で区切る
   - まだ作っていない ID を書くとその ID を先に作った人が管理者になる
3. 「デプロイする」の命令をもう一度動かす

### 新しい版に上げる

新しい版を取り込んだら、`npm install` をして、「データベースを作る」の表を作る命令と「デプロイする」の命令をもう一度動かします。
保存したシートは消えません。

### タグを送って自動でデプロイする

自分の GitHub のリポジトリに次の 3 つのシークレットを登録すると、タグを送るたびに、検査とテストに合格した版がデプロイされます。
先に「デプロイする」までを済ませてください。

- `CLOUDFLARE_API_TOKEN` は Cloudflare の API トークン
  - 権限は「Workers Scripts」と「D1」の編集の 2 つ
- `CLOUDFLARE_ACCOUNT_ID` は Cloudflare のアカウントの ID
- `GAME_DATA` は次の命令で出てくる文字

```bash
tar cz game-data | base64
```

- 登録する場所はリポジトリの「Settings」の「Secrets and variables」の「Actions」
- `game-data/` を直した時は `GAME_DATA` を登録し直す
- `.env.secrets` を直した時は「デプロイする」の命令を自分で動かす
- タグを送らずにデプロイする時は「Actions」の「デプロイ」で「Run workflow」を押す
  - 選んだブランチのいちばん新しい記録がデプロイされる

## 開発

```bash
npm run dev        # 手元で動かす
npm run build      # 公開用のファイルを組み立てる
npm run typecheck  # 型を検査する（先に build を 1 回動かす）
npm test           # 自動のテストを動かす
```

画面は Vue と TypeScript で書き、サーバーは Cloudflare Workers とデータベースの D1 で動かしています。

- [要求仕様書](docs/SPECS/) はサイトの動きを決める
- [設計書](docs/design.md) は仕様の実現の仕方を決める

文書の中の「ゆとシート」は、参考にした[ゆとシートⅡ](https://github.com/yutorize/ytsheet2)のことです。
`Code/` で始まる場所は作者の手元の資料で、このリポジトリにはありません。

## ライセンス

ソースコードは [MIT ライセンス](LICENSE)です。
サイトが使うライブラリのライセンスは、動かしたサイトの `/licenses` に出ます。

ゲームの権利は、それぞれの権利者にあります。

- (C)力造／N.G.P.／DucQrews／アークライト／新紀元社「武装伝奇RPG 神我狩」
