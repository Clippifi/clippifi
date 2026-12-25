"use client";

import { useEffect, useState } from "react";

export type Section = { id: string; title: string };

/** The list of sections beside a legal page; the one being read is dark. */
export default function Contents({ sections }: { sections: Section[] }) {
  const [reading, setReading] = useState(sections[0]?.id);

  useEffect(() => {
    const headings = sections.map(({ id }) => document.getElementById(id)).filter((el) => el !== null);
    const update = () => {
      const passed = headings.filter((el) => el.getBoundingClientRect().top < innerHeight * 0.3);
      setReading((passed.at(-1) ?? headings[0])?.id);
    };
    // Headings crossing the reading line are the only moments the answer can change.
    const seen = new IntersectionObserver(update, { rootMargin: "0px 0px -70% 0px" });
    headings.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [sections]);

  return (
    <ul className="space-y-2.5 text-sm">
      {sections.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={id === reading ? "location" : undefined}
            className="block text-black/55 transition-colors hover:text-black aria-[current]:font-medium aria-[current]:text-black"
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );
}
