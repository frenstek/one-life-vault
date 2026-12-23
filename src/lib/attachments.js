/** Announcement attachments are either an image or a PDF filed under Documents. */
export const isPdfLink = (url) => /\.pdf($|[?#&])/i.test(url || '');

export function attachmentName(url) {
  const path = decodeURIComponent((url || '').split('path=').pop().split(/[?#&]/)[0]);
  return path.split('/').pop();
}
