// Runtime configuration (edit WITHOUT rebuilding). Images resolve to R2_BASE_URL + "/" + image_key (every key starts with "lebanese/").
//   production : the shared public bucket (italian-recipe); all Lebanese keys live under lebanese/ (no trailing slash)
//   local preview without R2 : "/media"   (files under web/public/media, copied to dist/media)
window.APP_CONFIG = {
  R2_BASE_URL: "https://pub-620dfbea37484e3db86c6b716f7f07d8.r2.dev",
};
