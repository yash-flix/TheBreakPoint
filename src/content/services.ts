import {
  FileText,
  MessagesSquare,
  ScanText,
  ShieldCheck,
  TicketCheck,
  AudioLines,
  Headphones,
  Workflow,
} from 'lucide-react';

export const services = [
  {
    id: 'whatsapp',
    icon: MessagesSquare,
    group: 'Customer operations',
    title: 'Enterprise WhatsApp agents',
    steps: [
      'Receive an enquiry',
      'Collect booking details',
      'Hand off to staff',
    ],
    copy: 'Qualify inbound enquiries, collect booking details, or guide partner onboarding. Hand the thread to a person with the information already gathered.',
    check:
      'Track qualified enquiries and whether staff receive enough context to take over.',
  },
  {
    id: 'sales-voice',
    icon: AudioLines,
    group: 'Sales',
    title: 'AI sales calling agents',
    steps: ['Call back a lead', 'Record their needs', 'Update the CRM'],
    copy: 'Answer inbound sales calls or make requested callbacks. Capture the caller’s needs, record the outcome in your CRM, and pass uncertain cases to a person.',
    check:
      'Track whether qualified callers reach the right team. Keep cold calls outside the pilot.',
  },
  {
    id: 'contact-center',
    icon: Headphones,
    group: 'Customer operations',
    title: 'Contact-center copilots and QA',
    steps: ['Read the transcript', 'Draft a summary', 'Flag for review'],
    copy: 'Give support staff relevant guidance and a draft call summary. Flag conversations for review, with the source transcript available to the reviewer.',
    check:
      'Compare after-call work and check whether summaries omit promises or next steps.',
  },
  {
    id: 'omnichannel',
    icon: Workflow,
    group: 'Customer operations',
    title: 'Multichannel customer service',
    steps: ['Identify the order', 'Check its status', 'Reply across channels'],
    copy: 'Help customers check an order, reschedule, or open a case across phone, chat, and WhatsApp. Preserve context when the conversation changes channels.',
    check:
      'Test whether customers finish the task and whether exceptions reach the right queue.',
  },
  {
    id: 'it-service',
    icon: TicketCheck,
    group: 'Shared services',
    title: 'IT and shared-services automation',
    steps: [
      'Read the ticket',
      'Request missing details',
      'Route to the right team',
    ],
    copy: 'Collect missing details, classify new tickets, and route them in your existing system. Draft responses for review when a request needs judgment or approval.',
    check:
      'Compare first-pass routing and count tickets sent back for more information.',
  },
  {
    id: 'document-intake',
    icon: ScanText,
    group: 'Document operations',
    title: 'Document intake and review',
    steps: ['Extract PDF fields', 'Compare records', 'Flag discrepancies'],
    copy: 'Extract fields from PDFs and email attachments, compare them against existing records, and flag discrepancies for a reviewer.',
    check:
      'Measure field-level accuracy, including scans and unusual layouts, before expanding automation.',
  },
  {
    id: 'knowledge',
    icon: FileText,
    group: 'Internal knowledge',
    title: 'Enterprise knowledge assistants',
    steps: ['Check permissions', 'Search approved sources', 'Cite the policy'],
    copy: 'Answer questions from approved policies and manuals, cite sources, and respect document permissions. Say when the available sources do not support an answer.',
    check:
      'Check citations, refused answers, and whether users are kept out of documents they cannot access.',
  },
  {
    id: 'evaluation',
    icon: ShieldCheck,
    group: 'Quality assurance',
    title: 'AI evaluation and production readiness',
    steps: ['Select test cases', 'Measure failures', 'Review rollout criteria'],
    copy: 'Test an existing assistant on realistic and difficult cases. Establish a baseline for wrong answers, failed actions, cost, and latency before a larger rollout.',
    check:
      'Save a repeatable set of tests and define when to expand, pause, or stop the rollout.',
  },
];
