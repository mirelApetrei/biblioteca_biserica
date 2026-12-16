<!-- Admin: download the list of books as Excel or PDF. -->
<script lang="ts">
  import { ro } from '../../i18n/ro';
  import { saveFile } from '../../lib/save-file';
  import BottomSheet from '../../ui/BottomSheet.svelte';
  import Button from '../../ui/Button.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import { bookList } from './book-list';
  import { bookListPdf } from './book-list-pdf';
  import { bookListXlsx, XLSX_TYPE } from './book-list-xlsx';
  import { PDF_TYPE } from './pdf';

  let open = $state(false);

  async function download(kind: 'xlsx' | 'pdf') {
    try {
      const list = bookList(catalog.books);
      const day = new Date().toLocaleDateString('sv-SE'); // 2026-12-16
      const bytes = kind === 'pdf' ? bookListPdf(list) : bookListXlsx(list);
      open = false;
      await saveFile(bytes, `PhilaBooks-${day}.${kind}`, kind === 'pdf' ? PDF_TYPE : XLSX_TYPE);
    } catch {
      showToast(ro.common.error);
    }
  }
</script>

<Button variant="secondary" full onclick={() => (open = true)}>{ro.export.button}</Button>
<BottomSheet {open} title={ro.export.button} onclose={() => (open = false)}>
  <p>{ro.export.hint}</p>
  <Button full onclick={() => download('xlsx')}>{ro.export.excel}</Button>
  <Button full variant="secondary" onclick={() => download('pdf')}>{ro.export.pdf}</Button>
</BottomSheet>

<style>
  p {
    margin: 0;
    color: var(--color-muted);
  }
</style>
