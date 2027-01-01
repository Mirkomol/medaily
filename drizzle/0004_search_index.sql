-- Drizzle virtual jadvalni bilmaydi, shuning uchun u qölda yoziladi.
-- rowid: post_translations.id. Matn `foldText` bilan soddalashtirib yoziladi,
-- `npm run db:migrate` uni har safar nashr etilgan postlardan qayta tuzadi.
CREATE VIRTUAL TABLE `search_index` USING fts5(
  locale UNINDEXED,
  title,
  body,
  tokenize = 'unicode61 remove_diacritics 0'
);
