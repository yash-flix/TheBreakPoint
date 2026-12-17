import { ArrowDownRight, CalendarDays, MessageCircle, UserRound } from 'lucide-react';
import './BookingHandoff.css';

export default function BookingHandoff() {
    return (
        <figure className="bp-handoff">
            <figcaption className="bp-handoff__caption">Example <span aria-hidden="true">/</span> Booking enquiry</figcaption>
            <ol className="bp-handoff__stages">
                <li className="bp-handoff__message">
                    <MessageCircle size={21} strokeWidth={1.65} aria-hidden="true" />
                    <div>
                        <p className="bp-handoff__label">Customer message</p>
                        <blockquote>“I’d like to book a demo.”</blockquote>
                    </div>
                </li>
                <li className="bp-handoff__transfer">
                    <ArrowDownRight size={23} strokeWidth={1.55} aria-hidden="true" />
                    <p>AI passes the request to your team.</p>
                </li>
                <li className="bp-handoff__task">
                    <div className="bp-handoff__task-heading">
                        <div className="bp-handoff__calendar" aria-hidden="true"><CalendarDays size={22} strokeWidth={1.6} /></div>
                        <div>
                            <p className="bp-handoff__label">For your team</p>
                            <p className="bp-handoff__task-title">Demo request</p>
                        </div>
                    </div>
                    <p className="bp-handoff__detail">Ready for staff review</p>
                    <p className="bp-handoff__status"><UserRound size={15} strokeWidth={1.7} aria-hidden="true" /> Your team confirms the time.</p>
                </li>
            </ol>
        </figure>
    );
}
