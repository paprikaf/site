import { experience, type Experience } from '@/data/portfolio';

export function ExperienceList({
  entries = experience,
}: {
  entries?: Experience[];
}) {
  return (
    <div className="experience-list">
      {entries.map(({ company, roles, summary }) => (
        <article key={company}>
          <h3>{company}</h3>
          <ul>
            {roles.map(({ title, period }) => (
              <li key={title}>
                <span>{title}</span>
                <span className="experience-date">{period}</span>
              </li>
            ))}
          </ul>
          <p>{summary}</p>
        </article>
      ))}
    </div>
  );
}
