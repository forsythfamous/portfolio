// Hand-maintained profile content. Project claims must be backed by a repository
// or a verifiable credential (see ~/career/evidence); the About opening states
// career background in plain language for non-technical readers. No employer names.

export const profile = {
  name: 'Forsyth Famous',
  role: 'Cloud Infrastructure & DevOps Engineer',
  statement:
    'I build infrastructure that shows its own working: every change is proposed, gated, then committed. ' +
    'This site runs that way. The diagram is its pipeline, live.',
  meta: 'Kraków, Poland · Azure · AWS · Terraform · Kubernetes',
  about: [
    "I'm a cloud infrastructure and DevOps engineer in Kraków with 6+ years in tech. I keep Azure and AWS platforms for large enterprise customers secure and running: managing access and governance, resolving incidents, and automating the manual work that slows teams down.",
    "I'm a Microsoft Certified DevOps Engineer Expert, Azure Network Engineer and Azure Administrator.",
    'In my own projects I go deeper into the engineering: systems that stay correct when a message arrives twice, deployments that refuse the wrong target, and changes that only ship after review. The case studies above show how I work.',
  ],
  email: 'forsyth.azure@gmail.com',
  links: {
    github: 'https://github.com/forsythfamous',
    linkedin: 'https://www.linkedin.com/in/forsythazure',
    devto: 'https://dev.to/forsyth_famous_',
  },
};

// Credentials, linked to Microsoft Learn share pages (verified 2026-12-27).
const learn = (id: string) => `https://learn.microsoft.com/api/credentials/share/en-us/Forsythfamous-3964/${id}?sharingId=AE41C8CE11434D50`;

export const certifications = [
  { code: 'AZ-400', name: 'DevOps Engineer Expert', earned: 'Jun 2026', url: learn('5BAAF193E17745D8') },
  { code: 'AZ-700', name: 'Azure Network Engineer Associate', earned: 'Jun 2025', url: learn('C1CC44551BE33731') },
  { code: 'AZ-104', name: 'Azure Administrator Associate', earned: 'Feb 2026', url: learn('DF92838DC9D2E7C0') },
];

// Only the infrastructure, networking, security and identity credentials;
// Power Automate and Purview are left off the site.
export const appliedSkills = [
  {
    area: 'Delivery and containers',
    items: [
      { name: 'Implement security through a pipeline using Azure DevOps', url: learn('E5FC531DF031A315') },
      { name: 'Deploy cloud-native apps using Azure Container Apps', url: learn('4270FA656E00BEE3') },
    ],
  },
  {
    area: 'Networking, storage and monitoring',
    items: [
      { name: 'Configure secure access to your workloads using Azure networking', url: learn('5AC8EB7AB20FD728') },
      { name: 'Secure storage for Azure Files and Azure Blob Storage', url: learn('D2AA4099D50AE689') },
      { name: 'Deploy and configure Azure Monitor', url: learn('64970AD0DDB23409') },
      { name: 'Get started with cloud security and monitoring tasks', url: learn('871FEFDE3CFDE403') },
    ],
  },
  {
    area: 'Identity and administration',
    items: [
      { name: 'Administer Active Directory Domain Services', url: learn('CBD217E553C8EAAA') },
      { name: 'Get started with identities and access using Microsoft Entra', url: learn('770CE074C6822AA9') },
      { name: 'Get started with Azure management tasks', url: learn('B80F55F3470B0214') },
    ],
  },
];

// Propose · Gate · Commit: the method, with where each part is evidenced.
export const method = [
  {
    step: 'Propose',
    text: 'Anything that wants to change the system produces a proposal, never the change itself: a model drafting a ledger entry, an agent drafting a case study, a release tag asking to go to production.',
    evidence: { label: 'KONTA: the model drafts, never writes', href: '/work/konta/#d-01' },
  },
  {
    step: 'Gate',
    text: 'A person or a check that cannot be skipped decides: a confirmation, a reviewed pull request, a deploy script that refuses the wrong project or an untagged commit.',
    evidence: { label: 'JahUs: guarded production deploys', href: '/work/jahus/#d-02' },
  },
  {
    step: 'Commit',
    text: 'Only deterministic code applies an approved change, atomically and idempotently, and the result is verified afterwards rather than assumed.',
    evidence: { label: 'This site: agent drafts merge by PR', href: '/work/this-site/#d-04' },
  },
];
