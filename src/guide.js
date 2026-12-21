// One navigation bar, one open screen. Moving the bar preserves its buttons,
// event handlers and keyboard navigation across the native modal dialogs.
export function openPage($, page) {
  for (const id of ['journal', 'satchel', 'ranks']) {
    const other = $(id)
    if (other === page || !other.open) continue
    other.close()
  }
  const map = page === $('journal')
  if (!map) {
    $('tabMap').setAttribute('aria-pressed', 'false')
    $('tabBook').setAttribute('aria-pressed', 'false')
  }
  $('seePack').setAttribute('aria-pressed', String(page === $('satchel')))
  $('openRanks').setAttribute('aria-pressed', String(page === $('ranks')))
  $(page.id + 'Header').prepend($('guideNav'))
  if (!page.open) page.showModal()
}
