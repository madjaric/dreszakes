import Link from "next/link";

type Props = {
  id?: string;
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  lead?: string;
  link?: { href: string; label: string };
  as?: "h1" | "h2";
};

export default function SectionHead({ id, index, eyebrow, title, lead, link, as: Tag = "h2" }: Props) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between" data-reveal>
      <div>
        <p className="eyebrow flex items-center gap-3">
          {index && <span className="text-lime">{index}</span>}
          <span className="h-px w-8 bg-line" aria-hidden />
          {eyebrow}
        </p>
        <Tag id={id} className="display display-lg mt-4">{title}</Tag>
        {lead && <p className="mt-5 max-w-[52ch] text-silver">{lead}</p>}
      </div>
      {link && <Link href={link.href} className="btn btn-ghost shrink-0 self-start md:self-auto">{link.label}</Link>}
    </div>
  );
}
