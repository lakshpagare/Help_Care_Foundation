import { HttpError, ok, parseBody, publicRoute } from "@/lib/api";
import { Event, EventRegistration } from "@/models";
import { eventRegistrationSchema } from "@/validations/public";
import { notify } from "@/services/audit";
import { sendEmail } from "@/services/email";

export const POST = publicRoute<{ id: string }>({ name: "event-register", limit: 5 }, async (req, { params }) => {
  const input = await parseBody(req, eventRegistrationSchema);
  const ev = await Event.findOne({ _id: params.id, published: true }).lean<{ _id: unknown; title: { en: string }; startAt: Date; registrationOpen: boolean; status: string; capacity: number }>();
  if (!ev) throw new HttpError(404, "Event not found");
  if (!ev.registrationOpen || ev.status !== "scheduled" || new Date(ev.startAt) < new Date()) throw new HttpError(409, "Registration is closed for this event");

  // Atomic capacity check: only increments if seats remain.
  const capFilter = ev.capacity > 0 ? { registrationCount: { $lte: ev.capacity - input.attendees } } : {};
  const seat = await Event.updateOne({ _id: params.id, ...capFilter }, { $inc: { registrationCount: input.attendees } });
  if (seat.modifiedCount !== 1) throw new HttpError(409, "Sorry, this event is full");
  try {
    await EventRegistration.create({ ...input, event: params.id });
  } catch (e) {
    await Event.updateOne({ _id: params.id }, { $inc: { registrationCount: -input.attendees } });
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "You are already registered for this event");
    throw e;
  }
  await notify({ type: "event", title: `New registration: ${ev.title.en}`, message: `${input.name} (${input.attendees})`, link: "/admin/events", module: "events" });
  await sendEmail({ to: input.email, subject: `Registration confirmed — ${ev.title.en}`, title: "You are registered", paragraphs: [`Dear ${input.name},`, `Your registration for "${ev.title.en}" on ${new Date(ev.startAt).toLocaleString("en-IN")} is confirmed.`] });
  return ok({ registered: true }, { status: 201 });
});
