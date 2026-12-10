import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BedDouble, MessageCircle, KeyRound, Check } from "lucide-react";
import { MarketingShell } from "@/components/marketing/shell";
import { InquiryForm } from "@/components/marketing/inquiry-form";
import { hospitalityOffers } from "@/lib/sales-knowledge";
import s from "@/components/marketing/hospitality.module.css";

const questions = [
  [
    "Does this replace my booking engine?",
    "The website can link to the booking engine you already use. The standard packages do not include live availability, reservation processing or guest payments.",
  ],
  [
    "What if I don’t have a website?",
    "Share a link to your Booking.com listing, Google Maps profile or Instagram page. The review will focus on the information guests can find and how they can contact you.",
  ],
  [
    "How long does a project take?",
    "Starter is estimated at 5–7 working days after the deposit is received and approved materials are complete. A Showcase schedule is agreed in the proposal. Feedback delays or new scope can change the schedule.",
  ],
  [
    "Can I edit the website myself?",
    "Self-service editing and a CMS are not included in the standard packages. Content updates can be quoted separately, or an editing system can be scoped before work begins.",
  ],
  [
    "Who owns the website?",
    "After final payment, you receive the agreed source code, content and handover guide. Domain and hosting accounts should be in your control. Third-party assets keep their own licences.",
  ],
  [
    "What happens after launch?",
    "The standard proposal includes 14 days of support for bugs against the agreed scope. New content, features and ongoing maintenance are quoted separately.",
  ],
];
const steps = [
  [
    "Review",
    "Share your property link. Receive a one-page note with practical improvements.",
  ],
  [
    "Agree the scope",
    "Approve the pages, features, price, schedule and payment terms before paying a deposit.",
  ],
  [
    "Build and refine",
    "Once the deposit and materials are complete, review a private preview. Two consolidated revision rounds are included.",
  ],
  [
    "Launch and handover",
    "Approve the final site and pay the balance. Receive your source code, access and a short guide.",
  ],
];


const concepts = [
 {slug:"seaside-guesthouse",title:"Seaside guesthouse",image:"coast-terrace.webp",text:"Room details, coastal character and a clear path to an enquiry."},
 {slug:"lakeside-wine-estate",title:"Lakeside wine estate",image:"wine-estate.webp",text:"A place for the property’s story, rooms and local experiences."},
 {slug:"city-apartments",title:"City apartments",image:"city-suite.webp",text:"Compare accommodation, amenities and arrival information."},
];
export default function HospitalityPage() {
 return <MarketingShell language="en" experience><main id="main" className={s.page}>
  <aside role="note" aria-label="Service availability notice" style={{width:'min(1200px,calc(100% - 40px))',margin:'108px auto -24px',padding:'16px 20px',border:'1px solid #b7a58b',borderRadius:'10px',background:'#fffcf6',color:'#1c2e43',fontSize:'14px',lineHeight:'1.6'}}>
    <strong>Status notice (December 2026):</strong> Active international hospitality onboarding is temporarily paused while WUUS focuses 100% on its domestic Indonesian UMKM <em>Buat &amp; Kelola Website</em> service before expanding internationally. Existing demos remain viewable below, and Indonesian business owners can visit <Link href="/" style={{color:'#1c2e43',fontWeight:600,textDecoration:'underline'}}>WUUS Indonesia</Link>.
  </aside>
  <section className={s.hero} aria-labelledby="hospitality-title">
   <div className={s.heroCopy}><Link href="/" className={s.back}>WUUS · Web Untuk Usaha <ArrowUpRight size={15} /></Link><h1 id="hospitality-title">A place worth<br /><span>discovering.</span></h1><p>Give guests a clear picture of your property. Thoughtful websites for independent hotels, guesthouses and holiday stays.</p><div className={s.heroActions}><a href="#review" className={s.primary}>Let’s look at your website <ArrowUpRight size={19} /></a><a href="#examples" className={s.textLink}>Explore the designs <ArrowRight size={17} /></a></div></div>
   <div className={s.heroScene}><div className={s.arch} aria-hidden="true" /><Link href="/hospitality/demo/seaside-guesthouse" className={s.propertyPreview}><span className={s.browser}><i /><i /><i /><span>WUUS · Design concept</span><ArrowUpRight size={14} /></span><div className={s.heroImage}><Image src="/images/hospitality/booking-concept/coast-terrace.webp" alt="Coastal terrace in a fictional guesthouse design concept" fill priority sizes="(max-width:800px) 90vw, 48vw" /></div><div className={s.previewCaption}><span>Seaside guesthouse</span><span>Explore this design <ArrowUpRight size={15} /></span></div></Link><div className={s.roomNote}><BedDouble size={23} /><span>Your rooms.<br /><strong>Their next stay.</strong></span></div><span className={s.conceptNote}>Design concept · AI-generated imagery</span></div>
  </section>
  <div className={s.proof}>{['Designed for mobile','Written scope and fixed price','Preview before final payment','Source code handover'].map(text=><span key={text}><Check size={16} />{text}</span>)}</div>
  <section id="build" className={s.services}><div className={s.sectionHead}><h2>Everything guests need.<br />A clear next step.</h2><p>Part of WUUS: the same care for design, usability and a straightforward handover, tailored to hospitality.</p></div><div className={s.serviceRows}>{[{title:'Your rooms, clearly presented.',text:'Room types, amenities and photographs, easy to explore on a phone.',Icon:BedDouble},{title:'A direct way to reach you.',text:'Clear email, WhatsApp or links to the booking engine you already use.',Icon:MessageCircle},{title:'A website you can keep.',text:'Agreed source code and a practical guide, with domain and hosting in your control.',Icon:KeyRound}].map(({title,text,Icon})=><article key={title}><Icon size={25} /><h3>{title}</h3><p>{text}</p></article>)}</div></section>
  <section id="examples" className={s.section}><div className={s.sectionHead}><h2>Different places.<br />Their own character.</h2><p>Explore the full websites and enquiry flows. Fictional properties and AI-generated imagery are used for these design concepts.</p></div><div className={s.concepts}>{concepts.map(c=><article key={c.slug}><Link className={s.conceptImage} href={'/hospitality/demo/'+c.slug}><Image src={'/images/hospitality/booking-concept/'+c.image} alt={c.title+' design concept'} fill sizes="(max-width:700px) 90vw, 32vw" /><span>View design <ArrowUpRight size={17} /></span></Link><h3><Link href={'/hospitality/demo/'+c.slug}>{c.title}</Link></h3><p>{c.text}</p></article>)}</div><Link className={s.collectionLink} href="/#examples">Explore WUUS designs for other businesses <ArrowRight size={18} /></Link></section>
  <section id="process" className={s.process}><div><h2>Clear steps.<br />A shared direction.</h2><p>Written updates and a private preview keep the project clear across time zones. Your scope, schedule and costs are agreed before work starts.</p><div className={s.processMap}><span>Scope</span><ArrowRight /><span>Preview</span><ArrowRight /><span>Handover</span></div></div><ol>{steps.map(([title,body],i)=><li key={title}><span>{i+1}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol></section>
  <section id="pricing" className={s.section}><div className={s.sectionHead}><h2>A clear scope.<br />A clear starting price.</h2><p>Introductory rates for the first two signed website projects. The written proposal confirms your scope and total cost.</p></div><div className={s.prices}>{hospitalityOffers.map(offer=><article key={offer.name}><h3>{offer.name}</h3><p>{offer.name==='Starter'?'A focused first website for your property.':'More room for your rooms and local story.'}</p><strong className={s.price}>€{offer.price}</strong><span className={s.priceNote}>Project price · 50% deposit</span><ul>{offer.features.map(f=><li key={f}><Check size={15} />{f}</li>)}</ul><a href="#review" className={s.primary}>Discuss {offer.name}<ArrowUpRight size={17} /></a></article>)}</div><details className={s.terms}><summary>What’s included, and what’s quoted separately</summary><p>You provide approved text and licensed photos. Domain, commercial hosting, translations, CMS and maintenance are quoted separately. Booking engines, guest payments and live AI are outside these packages. Applicable taxes and the payable total are confirmed before a deposit. The balance is due after preview approval, before launch and handover. <Link href="/hospitality/terms">Read the project terms</Link>.</p></details></section>
  <section id="faq" className={s.faq}><div><h2>Before you begin.</h2><p>A few useful answers, from booking tools to ownership.</p></div><div>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
  <section id="review" className={s.contact}><div><h2>Let’s look at<br />your property online.</h2><p>Ask for a free one-page review or discuss a website project. Share your property link and receive a personal reply by email within two working days.</p><p>The review includes three observations and one practical next step, covering mobile layout, room information and the direct enquiry path.</p><a className={s.textLink} href="mailto:hallo@webuntukusaha.com">Prefer email? Contact WUUS <ArrowUpRight size={17} /></a></div><InquiryForm source="hospitality" /></section>
  <aside className={s.bridge}><div><h2>A different business?<br />You’re still in the right place.</h2><p>WUUS also builds websites, catalogues and practical systems for businesses across Indonesia.</p></div><Link href="/" className={s.primary}>Explore WUUS Indonesia <ArrowUpRight size={19} /></Link></aside>
 </main></MarketingShell>;
}
