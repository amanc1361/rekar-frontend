import Image from 'next/image';
import { BookOpen, ChevronDown, FileText, Package, Plus, WalletCards } from 'lucide-react';
import styles from './PublicExperience.module.css';

const RELATED_OPERATIONS = [
  { title: 'گردش کالا در انبار', description: 'حواله و کاردکس مرتبط با فاکتور', icon: Package },
  { title: 'سند حسابداری', description: 'پیگیری اثر مالی از سند مبنا', icon: BookOpen },
  { title: 'دریافت و تسویه', description: 'ادامه‌ی عملیات در خزانه‌داری', icon: WalletCards },
] as const;

/** A data-free view of the real invoice structure; no customer records or financial figures. */
export function LandingProductPreview() {
  return (
    <figure className={styles.preview} aria-label="ساختار ثبت فاکتور فروش و ارتباط آن با انبار، حسابداری و خزانه‌داری">
      <figcaption className={styles.previewBar}>
        <span className={styles.previewBrand}>
          <Image src="/brand/logo-mark-128.png" alt="" width={28} height={28} className="brand-logo-light" />
          <Image src="/brand/logo-mark-white-512.png" alt="" width={28} height={28} className="brand-logo-dark" />
          محیط کار ریکار
        </span>
        <span>نمای ساختار فاکتور فروش</span>
      </figcaption>
      <div className={styles.previewGrid}>
        <div className={styles.invoice}>
          <div className={styles.documentHeading}>
            <div><p>فروش / فاکتورها</p><h2>ثبت فاکتور فروش</h2></div>
            <span className={styles.documentState}>پیش‌نویس</span>
          </div>
          <div className={styles.previewFields}>
            {['مشتری', 'انبار پیش‌فرض', 'تاریخ فاکتور'].map((label) => (
              <div key={label} className={styles.previewField}>
                {label}<span>انتخاب کنید<ChevronDown size={13} aria-hidden="true" /></span>
              </div>
            ))}
          </div>
          <div className={styles.previewTable}>
            <div className={styles.tableLabels}>
              <span>کالا / خدمت</span><span>انبار</span><span>مقدار</span><span>خالص</span>
            </div>
            <div className={styles.emptyDocument}>
              <FileText size={23} aria-hidden="true" />
              <p>اقلام فاکتور، انبار و جزئیات مالی در همین سند ثبت می‌شوند.</p>
            </div>
            <div className={styles.documentBottom}>
              <span><Plus size={14} aria-hidden="true" />کالا یا خدمت</span>
              <span>جمع فاکتور پس از ثبت اقلام</span>
            </div>
          </div>
        </div>
        <aside className={styles.flowAside}>
          <h3>از یک عملیات، تا بخش‌های مرتبط</h3>
          <p>ارتباط سندها در ادامه‌ی کار باقی می‌ماند.</p>
          {RELATED_OPERATIONS.map(({ title, description, icon: Icon }) => (
            <div className={styles.flowItem} key={title}>
              <Icon size={19} aria-hidden="true" />
              <div><strong>{title}</strong><p>{description}</p></div>
            </div>
          ))}
        </aside>
      </div>
    </figure>
  );
}
