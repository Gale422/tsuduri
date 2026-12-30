-- 日時はどれも、1970 年 1 月 1 日の 0 時（協定世界時）からの秒数

create table accounts (
  id integer primary key,
  -- 利用者がログインの時に書く ID
  login_id text not null unique collate nocase,
  -- まだ決めていなければ空の文字列
  player_name text not null default '',
  -- パスワードの計算に使うソルト
  salt text not null,
  -- パスワードから計算した値の SHA-256
  password_hash text not null,
  recovery_code text not null unique,
  -- パスワードを続けて間違えた回数
  failures integer not null default 0,
  -- この日時までログインを止める
  locked_until integer not null default 0
);

create table logins (
  -- Cookie に置く鍵の SHA-256
  key_hash text primary key,
  account integer not null references accounts on delete cascade,
  started_at integer not null
);

create index logins_by_account on logins (account);
create index logins_by_start on logins (started_at);

create table sheets (
  game text not null,
  id text not null,
  owner integer not null references accounts on delete cascade,
  secrecy text not null,
  listing text not null,
  -- 使う画像の ID。画像がなければ null
  image text,
  -- 最新の版を保存した日時
  saved_at integer not null,
  -- 一覧の値の JSON。作者として扱う人に見せる値と、ほかの人に見せる値
  author_values text not null,
  other_values text not null,
  primary key (game, id)
);

create index sheets_by_owner on sheets (owner, game);
create index sheets_by_image on sheets (image);

create table versions (
  game text not null,
  id text not null,
  saved_at integer not null,
  -- 付けていなければ空の文字列
  name text not null default '',
  -- JSON を gzip で縮めたもの
  content blob not null,
  primary key (game, id, saved_at),
  foreign key (game, id) references sheets on delete cascade
);

create table images (
  id text primary key,
  -- MIME の型
  type text not null,
  content blob not null,
  saved_at integer not null
);

create index images_by_saving on images (saved_at, id);

create table deleted_sheets (
  game text not null,
  id text not null,
  primary key (game, id)
);
