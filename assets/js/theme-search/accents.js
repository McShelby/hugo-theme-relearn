// readers often type words without their accents; composed again, so scripts that
// decompose without accents, like Hangul, come out as they went in

export function withoutAccents(word) {
  return (
    word
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      // letters of their own in Unicode, but typed without their mark as well
      .replace(/ł/g, 'l')
      .replace(/ı/g, 'i')
  );
}
