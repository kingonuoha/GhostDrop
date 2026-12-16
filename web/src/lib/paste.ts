/**
 * Shared clipboard file helpers.
 * Source: docs/tasks/step-16-v019-text-fidelity-and-connection-copy/web-task.md 1.5.
 *
 * Two paste paths exist: the window level handler in `useClipboardPaste` and the
 * composer's own `onPaste`. A screenshot often arrives with an empty name, so
 * both paths read and name the clipboard files through this one module and can
 * never drift from each other.
 */

/**
 * Files carried by one clipboard event, with every unnamed entry named.
 *
 * Image and file entries win over their text twin, so one screenshot never
 * sends twice. An empty clipboard returns an empty list, which lets a caller
 * leave the keystroke alone instead of swallowing it.
 */
export function readClipboardFiles(data: DataTransfer): File[] {
  const files: File[] = []

  for (const item of Array.from(data.items)) {
    if (item.kind !== 'file') continue
    const file = item.getAsFile()
    if (file) files.push(file)
  }

  if (files.length === 0) {
    for (const file of Array.from(data.files)) files.push(file)
  }

  return files.map((file, index) => namePastedFile(file, index))
}

/**
 * Gives an unnamed clipboard file a readable name, so the receiving card and
 * the saved file both say something a person recognises. An image keeps its own
 * subtype, so a pasted screenshot lands as `pasted-1.png`, and anything else
 * falls back to a plain text name.
 */
export function namePastedFile(file: File, index: number): File {
  if (file.name.trim().length > 0) return file

  const extension = file.type.startsWith('image/') ? (file.type.split('/')[1] ?? 'png') : 'txt'
  return new File([file], `pasted-${index + 1}.${extension}`, {
    type: file.type || 'application/octet-stream',
  })
}
