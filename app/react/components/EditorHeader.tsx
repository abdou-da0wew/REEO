import { useEffect, useState } from 'react';
import type { Locale } from '../../../src/i18n/locale';
import type { MessageKey } from '../../../src/i18n/types';
import type { TouchTool } from '../../../src/types';

const touchTools: ReadonlyArray<{ id: TouchTool; label: MessageKey }> = [
  { id: 'interact', label: 'interact' },
  { id: 'move', label: 'move' },
  { id: 'pan', label: 'pan' },
  { id: 'select', label: 'select' },
];

export function EditorHeader() {
  const [locale, setLocale] = useState<Locale>(() => window.reeoI18n.getLocale());
  const [activeTool, setActiveTool] = useState<TouchTool>('interact');
  const t = window.reeoI18n.t;

  useEffect(() => {
    const handleLocaleChange = (event: Event) => {
      const nextLocale = (event as CustomEvent<Locale>).detail;
      setLocale(nextLocale);
    };

    window.addEventListener('reeo:locale-change', handleLocaleChange);
    return () => window.removeEventListener('reeo:locale-change', handleLocaleChange);
  }, []);

  return (
    <header className="reeo-editor-header">
      <nav className="reeo-platform-bar" aria-label={t('editorTools')}>
        <label>
          <span className="material-icons" aria-hidden="true">
            language
          </span>
          <select
            id="reeo-language"
            aria-label={t('language')}
            value={locale}
            onChange={(event) => window.reeoI18n.setLocale(event.currentTarget.value)}
          >
            <option value="en">English</option>
            <option value="ar" lang="ar" dir="rtl">
              العربية
            </option>
            <option value="arz" lang="ar" dir="rtl">
              مصري
            </option>
          </select>
        </label>

        <button
          id="reeo-import"
          type="button"
          title={t('import')}
          onClick={() => window.reeo.importBoard()}
        >
          <span className="material-icons" aria-hidden="true">
            file_upload
          </span>
          <span>{t('import')}</span>
        </button>
        <button
          id="reeo-export"
          type="button"
          title={t('export')}
          onClick={() => window.reeo.exportBoard()}
        >
          <span className="material-icons" aria-hidden="true">
            file_download
          </span>
          <span>{t('export')}</span>
        </button>
        <button
          id="reeo-help"
          type="button"
          title={t('help')}
          aria-label={t('help')}
          onClick={() => window.reeoHelp.open()}
        >
          <span className="material-icons" aria-hidden="true">
            help_outline
          </span>
        </button>
      </nav>

      <nav className="reeo-touch-tools" aria-label={t('editorTools')}>
        {touchTools.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            data-touch-tool={id}
            aria-pressed={activeTool === id}
            onClick={() => {
              window.reeo.setTouchTool(id);
              setActiveTool(id);
            }}
          >
            {t(label)}
          </button>
        ))}
        <button
          id="reeo-add"
          type="button"
          title={t('addComponent')}
          aria-label={t('addComponent')}
          onClick={() => window.reeo.openComponentPicker()}
        >
          <span className="material-icons" aria-hidden="true">
            add
          </span>
        </button>
        <button
          id="reeo-fit"
          type="button"
          title={t('fitCircuit')}
          aria-label={t('fitCircuit')}
          onClick={() => window.reeo.fitCircuit()}
        >
          <span className="material-icons" aria-hidden="true">
            zoom_out_map
          </span>
        </button>
        <button
          id="reeo-zoom-out"
          type="button"
          title={t('zoomOut')}
          aria-label={t('zoomOut')}
          onClick={() => window.reeo.zoomBy(-20)}
        >
          −
        </button>
        <button
          id="reeo-zoom-in"
          type="button"
          title={t('zoomIn')}
          aria-label={t('zoomIn')}
          onClick={() => window.reeo.zoomBy(20)}
        >
          +
        </button>
      </nav>
    </header>
  );
}
