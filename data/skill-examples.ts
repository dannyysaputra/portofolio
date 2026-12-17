/** Synthetic examples of one requirement and one snippet. Only the first
 * label means the snippet explicitly describes hands-on work with the skill. */
export type Example = [string, "supported" | "unclear" | "missing"];

export const examples: Record<string, Example[]> = {
  Python: [
    ["Built a billing API in Python.", "supported"],
    ["Maintained Python jobs for the data team.", "supported"],
    ["Wrote Python scripts to validate daily imports.", "supported"],
    ["Ported a Ruby worker to Python.", "supported"],
    ["Learning Python in my spare time.", "unclear"],
    ["Skills include Python and Excel.", "unclear"],
    ["My team runs Python services.", "unclear"],
    ["No hands-on Python experience.", "missing"],
    ["Wrote a JavaScript CLI.", "missing"],
    ["Recruited Python engineers.", "missing"],
  ],
  SQL: [
    ["Optimized SQL joins for daily reports.", "supported"],
    ["Wrote SQL queries for a hospital dashboard.", "supported"],
    ["Maintained nightly SQL scripts.", "supported"],
    ["Tuned SQL queries under peak load.", "supported"],
    ["Familiar with SQL.", "unclear"],
    ["Studying SQL query plans.", "unclear"],
    ["Databases and SQL.", "unclear"],
    ["Built a dashboard without writing SQL.", "missing"],
    ["Wrote documentation for a design system.", "missing"],
    ["Maintained a NoSQL store.", "missing"],
  ],
  Kafka: [
    ["Built a Kafka consumer in Java.", "supported"],
    ["Maintained Kafka topics for billing events.", "supported"],
    ["Deployed Kafka brokers.", "supported"],
    ["Migrated events from RabbitMQ to Kafka.", "supported"],
    ["Interested in Kafka and streaming.", "unclear"],
    ["Our infrastructure team manages Kafka.", "unclear"],
    ["Kafka workshop attendee.", "unclear"],
    ["Hired Kafka consultants.", "missing"],
    ["Deployed RabbitMQ workers.", "missing"],
    ["Wrote a proposal to adopt Kafka.", "missing"],
  ],
};
