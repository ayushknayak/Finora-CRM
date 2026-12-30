export const types = [
  "Personal loan",
  "Home loan",
  "Education loan",
  "Vehicle loan",
];
export const accounts = ["Savings", "Current", "Salary", "Fixed deposit"];
export const fields = {
  customers:
    "name email phone owner dob gender occupation income address city state pin",
  employees: "name email phone department designation branch password",
  accounts: "customer type balance branch",
  leads: "name phone email product amount priority source owner due notes",
  loans: "customer product amount income employment months purpose file",
  kyc: "customer document file",
  complaints: "customer category title description priority file",
  tasks: "target title type due priority owner notes",
  interactions: "customer type notes",
};
export const options = {
  gender: ["Female", "Male", "Other"],
  priority: ["Medium", "High", "Low"],
  employment: ["Salaried", "Self-employed", "Student", "Other"],
  source: ["Walk-in", "Website", "Referral", "Phone", "Campaign"],
  category: [
    "ATM",
    "UPI",
    "Failed transaction",
    "Debit card",
    "Credit card",
    "Account",
    "Loan",
    "KYC",
    "Other",
  ],
  document: ["Demo ID", "Demo PAN", "Address proof", "Photo"],
  product: types,
  type: [
    "Call",
    "Meeting",
    "Email",
    "Document collection",
    "KYC review",
    "Loan review",
    "Complaint review",
    "Internal note",
  ],
};
export const stages = {
  customers: ["Active", "Inactive"],
  employees: ["Active", "Inactive"],
  accounts: ["Active", "Inactive"],
  leads: ["New", "Contacted", "Interested", "Submitted", "Converted", "Lost"],
  loans: [
    "Submitted",
    "Documents requested",
    "Under review",
    "Approved",
    "Rejected",
  ],
  kyc: ["Pending", "Under review", "Verified", "Rejected", "Resubmit"],
  complaints: ["Open", "In progress", "Resolved", "Closed", "Reopened"],
  tasks: ["Pending", "In progress", "Completed"],
};
export const labels = {
  dob: "Date of birth",
  income: "Annual income (₹)",
  amount: "Amount (₹)",
  balance: "Demo balance (₹)",
  owner: "Assigned employee",
  months: "Tenure (months)",
  target: "Customer or lead",
  file: "Demo file · PDF, PNG or JPEG up to 2 MB",
  due: "Follow-up time",
  pin: "PIN code",
  password: "Initial password",
  kyc: "KYC",
  logs: "Activity log",
};
export const title = (s) => labels[s] || s[0].toUpperCase() + s.slice(1);
export const required = {
  customers: "name email phone",
  employees: "name email password",
  accounts: "customer type balance",
  leads: "name phone product",
  loans: "customer product amount months income purpose",
  kyc: "customer document file",
  complaints: "customer category title description",
  tasks: "target title type due",
  interactions: "customer type notes",
};
