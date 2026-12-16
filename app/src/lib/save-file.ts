// Hands a generated file to the person: the share menu on phones, a normal download on computers.

/** Call it directly from a tap: phones only open the share menu right after one. */
export async function saveFile(bytes: Uint8Array<ArrayBuffer>, name: string, type: string) {
  const file = new File([bytes], name, { type });
  const isPhone = window.matchMedia('(pointer: coarse)').matches;
  if (isPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // closed the menu
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
