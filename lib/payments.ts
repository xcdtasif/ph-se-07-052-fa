import { CONNECTION_HREF, SERVICE_REQUEST_LABELS } from "./service-requests"
import type { Payment } from "./types"

/*
What a payment was for, whichever kind it is: an application's fee links to its job, a service
request's fee to the connection page
*/
export const paymentItem = ({ application, serviceRequest }: Payment) =>
  application
    ? {
        title: application.jobPosting.title,
        kind: "Application fee",
        href: `/jobs/${application.jobPosting.id}`,
        backLabel: "Back to the job",
        doneLabel: "View your application",
        doneNote: "Your application is submitted.",
      }
    : {
        title: serviceRequest ? SERVICE_REQUEST_LABELS[serviceRequest.type] : "Service",
        kind: "Service fee",
        href: CONNECTION_HREF,
        backLabel: "Back to your connection",
        doneLabel: "View your connection",
        doneNote: "Your request is complete.",
      }
