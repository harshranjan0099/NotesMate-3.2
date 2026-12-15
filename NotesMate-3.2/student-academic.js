import { db } from "./firebase-config.js";
import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

export function connectAcademicFilters(subject, unit, { courseId, semester }) {
    let closed = false, generation = 0, stopUnits = () => {};
    function fill(select, hint, options = []) {
        const previous = select.value;
        select.replaceChildren(new Option(hint, ""), ...options);
        select.disabled = !options.length;
        if (previous && options.some(o => o.value === previous)) select.value = previous;
    }
    function watch(name, extra, receive, failed) {
        return onSnapshot(query(collection(db, name),
            where("courseId", "==", courseId),
            where("semester", "==", semester),
            where("active", "==", true), ...extra),
            snap => {
                if (!closed) receive(snap.docs.map(d => ({ ...d.data(), id: d.id })));
            }, err => {
                if (closed) return;
                console.error("Academic data", name, err.code);
                failed(err.code === "permission-denied" ? "Access denied. Check profile or rules." :
                    "Unable to load. Reopen this section.");
            });
    }
    function changeSubject() {
        const token = ++generation;
        stopUnits();
        const id = subject.value;
        fill(unit, id ? "Loading units…" : "Choose a subject first");
        if (!id) return;
        stopUnits = watch("units", [where("subjectId", "==", id)], rows => {
            if (token !== generation) return;
            rows.sort((a,b) => a.unitNumber - b.unitNumber);
            fill(unit, rows.length ? "Choose a unit" : "No active units yet",
                rows.map(r => new Option("Unit " + r.unitNumber + " · " + r.title, r.id)));
        }, message => { if (token === generation) fill(unit, message); });
    }
    subject.addEventListener("change", changeSubject);
    const stopSubjects = watch("subjects", [], rows => {
        const old = subject.value;
        rows.sort((a,b) => a.name.localeCompare(b.name));
        fill(subject, rows.length ? "Choose a subject" : "No active subjects yet",
            rows.map(r => new Option(r.name + " (" + r.code + ")", r.id)));
        if (old !== subject.value) changeSubject();
    }, message => { fill(subject, message); changeSubject(); });
    return () => {
        closed = true;
        stopSubjects();
        stopUnits();
        subject.removeEventListener("change", changeSubject);
    };
}
