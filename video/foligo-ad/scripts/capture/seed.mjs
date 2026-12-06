// Seeds Maya's job target, resume and cover letter documents (local dev only). Prints their ids.
import { login, api } from './lib.mjs';
export const JOB = {
  company: 'GreenCity Partners', position: 'Sustainability Program Analyst', url: 'https://careers.example.com/greencity/analyst',
  description: `GreenCity Partners helps universities and cities cut waste. We're hiring an entry-level Sustainability Program Analyst to design surveys, analyze program data, and present results to stakeholders. You'll run pilots with operations staff, measure impact, and turn findings into clear recommendations. Skills: survey design, data analysis (Excel/Python), stakeholder communication, project management.`,
};
const t = await login();
const job = await api(t, 'POST', '/goapply/jobs', { ...JOB, status: 'saved' }).catch(async (e) => { console.log('job:', e.message); return null; });
const resume = await api(t, 'POST', '/resume/documents', { name: 'Maya Chen — Sustainability Analyst', jobDescription: JOB.description, linkedJobId: job?.id });
const letter = await api(t, 'POST', '/goapply/cover-letters', { title: 'GreenCity Partners — Cover Letter', jobId: job?.id || null });
console.log(JSON.stringify({ job: job?.id, resume: resume.id, letter: letter.id }));
