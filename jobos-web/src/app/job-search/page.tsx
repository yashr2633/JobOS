import Link from "next/link";
import PublicInfoPage from "../components/PublicInfoPage";
import { getCachedCatalog } from "@/lib/jobs/cachedCatalog";
import { buildJobCollections, collectionPath, MIN_COLLECTION_JOBS } from "@/lib/seo/jobCollections";
import { catalogJobLocations } from "@/lib/seo/jobCities";
import { publicPageMetadata } from "@/lib/seo/metadata";
import { isPublicOpportunity, opportunityPath } from "@/lib/seo/jobs";

export const dynamic = "force-dynamic";
export const metadata = publicPageMetadata("/job-search", "India Job Search by Role, City and Experience", "Browse employer-listed fresher jobs, data analyst roles, internships and remote jobs in India. Read requirements and check where to apply.");

export default async function JobSearchHub() {
  const { jobs, warnings } = await getCachedCatalog();
  const collections = buildJobCollections(jobs).filter(item => item.jobs.length >= MIN_COLLECTION_JOBS);
  const cities = catalogJobLocations(jobs);
  const remote = jobs.filter(job => job.workMode === "Remote" && isPublicOpportunity(job)).slice(0, 6);
  return (
    <PublicInfoPage>
      <h1>Find jobs by role and city</h1>
      <p className="seo-lead">Choose a collection to see matching employer listings, read the job requirements and prepare your application.</p>
      <p>Starting your career? Check degree, graduation year and experience requirements before applying. For data analyst roles, look for the kind of reporting, data quality or dashboard work the employer actually lists.</p>
      {!!warnings.length && <p role="status">Some employer feeds are temporarily unavailable. Results may be incomplete.</p>}
      {collections.length > 0 && <section className="seo-card">
        <h2>Job categories</h2>
        <ul>{collections.filter(item => !item.city).map(item => (
          <li key={item.slug}><Link className="seo-link" prefetch={false} href={collectionPath(item)}>{item.title}</Link> ({item.jobs.length})</li>
        ))}</ul>
      </section>}
      <section className="seo-card">
        <h2>Remote jobs in India</h2>
        <p>Check the employer’s location and time-zone requirements before applying. Some remote roles still require you to live in a specified region.</p>
        {remote.length > 0 && <ul>{remote.map(job => <li key={job.id}><Link className="seo-link" prefetch={false} href={opportunityPath(job.id)}>{job.title} at {job.company}</Link></li>)}</ul>}
        <Link className="seo-link" href="/jobs?location=India&mode=Remote">Filter for remote jobs</Link>
      </section>
      {cities.map(city => {
        const local = collections.filter(item => item.city?.slug === city.slug);
        return <section className="seo-card" key={city.slug}>
          <h2><Link className="seo-link" prefetch={false} href={`/locations/${city.slug}`}>Jobs in {city.name}</Link></h2>
          {local.length > 0 && <ul>{local.map(item => (
            <li key={item.slug}><Link className="seo-link" prefetch={false} href={collectionPath(item)}>{item.title}</Link> ({item.jobs.length})</li>
          ))}</ul>}
        </section>;
      })}
      <div className="seo-actions"><Link className="seo-button" href="/jobs">Search all jobs</Link><Link className="seo-link" href="/opportunities">Browse the employer job directory</Link><Link className="seo-link" href="/job-alerts">Get jobs by email</Link></div>
    </PublicInfoPage>
  );
}

