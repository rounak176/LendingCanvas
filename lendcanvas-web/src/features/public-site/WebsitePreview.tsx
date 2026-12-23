import { ScrollReveal } from '../../shared/motion/ScrollReveal'
import {
  ArrowUpRight,
  ChevronDown,
  Mail,
  PanelTop,
  WalletCards,
} from 'lucide-react'
import type { Section } from '../../generated/lender-config'
import type { Workspace } from '../../shared/api/workspace'
import { SectionHeading } from '../../shared/ui/SectionHeading'

type Props = { workspace: Workspace; onApply: () => void }
type SectionProps = Props & { section: Section }

function WebsiteSection({
  section,
  workspace: { config, t },
  onApply,
}: SectionProps) {
  switch (section.type) {
    case 'hero':
      return (
        <section className="site-hero" id={section.id}>
          <span className="eyebrow">{config.branding.displayName}</span>
          <h2>{t(section.headingKey)}</h2>
          <p>{t(section.bodyKey)}</p>
          <button className="primary-button" onClick={onApply}>
            {t(section.ctaLabelKey)}
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </section>
      )
    case 'product_grid':
      return (
        <section className="site-section" id={section.id}>
          <h3>{t(section.headingKey)}</h3>
          {config.products
            .filter((product) => section.productIds.includes(product.id))
            .map((product) => {
              const currency = new Intl.NumberFormat(
                config.content.defaultLocale,
                {
                  style: 'currency',
                  currency: product.currency,
                  maximumFractionDigits: 0,
                },
              )
              return (
                <article className="product-card" key={product.id}>
                  <span className="product-symbol" aria-hidden="true">
                    <WalletCards size={23} />
                  </span>
                  <div>
                    <h4>{t(product.nameKey)}</h4>
                    <p>{t(product.descriptionKey)}</p>
                    <strong>
                      {t('platform.application.requestedRange', {
                        minimum: currency.format(product.amount.minimum),
                        maximum: currency.format(product.amount.maximum),
                      })}
                    </strong>
                  </div>
                </article>
              )
            })}
        </section>
      )
    case 'process':
      return (
        <section className="site-section" id={section.id}>
          <h3>{t(section.headingKey)}</h3>
          <ol className="process-grid">
            {section.items.map((item, index) => (
              <li key={item.titleKey}>
                <span className="step-number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h4>{t(item.titleKey)}</h4>
                <p>{t(item.bodyKey)}</p>
              </li>
            ))}
          </ol>
        </section>
      )
    case 'faq':
      return (
        <section className="site-section" id={section.id}>
          <h3>{t(section.headingKey)}</h3>
          {section.items.map((item) => (
            <details key={item.questionKey}>
              <summary>
                {t(item.questionKey)}
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <p>{t(item.answerKey)}</p>
            </details>
          ))}
        </section>
      )
    case 'contact':
      return (
        <section className="site-section contact-section" id={section.id}>
          <h3>{t(section.headingKey)}</h3>
          <p>{t(section.bodyKey)}</p>
          <a
            href={`mailto:${config.branding.contactEmail}`}
            aria-label={t(section.emailLabelKey)}
          >
            <Mail size={15} aria-hidden="true" />
            {config.branding.contactEmail}
          </a>
        </section>
      )
    case 'disclosures':
      return (
        <footer className="site-section disclosure-section" id={section.id}>
          <h3>{t(section.headingKey)}</h3>
          <p>{t(section.bodyKey)}</p>
          <div className="policy-links">
            {section.links.map((link) => (
              <a
                key={link.labelKey}
                href={link.url}
                target="_blank"
                rel="noreferrer"
              >
                {t(link.labelKey)}
              </a>
            ))}
          </div>
        </footer>
      )
  }
}

export function WebsitePreview({ workspace, onApply }: Props) {
  const { config, t } = workspace
  return (
    <>
      <SectionHeading
        title={t('platform.scaffold.website.title')}
        body={t('platform.scaffold.website.body')}
      />
      <div
        className="site-preview"
        data-palette={config.branding.theme.palette}
        data-radius={config.branding.theme.radius}
        data-density={config.branding.theme.density}
      >
        <div className="preview-chrome">
          <span className="chrome-dots" aria-hidden="true">
            <PanelTop size={14} />
          </span>
          <span>/l/{config.site.slug}</span>
          <span>{t('platform.scaffold.readOnly')}</span>
        </div>
        <header className="site-header">
          <strong>{config.branding.displayName}</strong>
          <nav aria-label={t('platform.accessibility.navigation')}>
            {config.website.navigation.map((item) => (
              <a key={item.sectionId} href={`#${item.sectionId}`}>
                {t(item.labelKey)}
              </a>
            ))}
          </nav>
        </header>
        {config.website.sections.map((section) => (
          <ScrollReveal key={section.id}>
            <WebsiteSection
              section={section}
              workspace={workspace}
              onApply={onApply}
            />
          </ScrollReveal>
        ))}
      </div>
    </>
  )
}
