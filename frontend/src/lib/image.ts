/**
 * Recorta a foto no centro (quadrado) e reduz para 256x256 em JPEG, no próprio navegador.
 * Assim a foto enviada no cadastro fica pequena (~20–40 KB), qualquer que seja o arquivo original.
 */
export async function resizeToAvatar(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Imagem muito grande. O limite é 8 MB.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Não foi possível ler esta imagem. Tente uma foto JPG ou PNG.');
  }

  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas
    .getContext('2d')!
    .drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();

  return canvas.toDataURL('image/jpeg', 0.85);
}
