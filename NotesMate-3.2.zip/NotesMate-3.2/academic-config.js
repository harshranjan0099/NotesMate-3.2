
/* =========================================================
   NOTESMATE — SHARED ACADEMIC CONFIGURATION
   PHASE 3.4 — ACADEMIC MANAGEMENT

   Shared between Admin Panel and Student Portal.
   Actual permissions remain controlled by Firestore Rules.
========================================================= */

"use strict";


/* 01. SUPPORTED COURSES */

export const ACADEMIC_COURSES = Object.freeze([

    Object.freeze({
        id: "bsc-biotechnology",
        name: "B.Sc. Biotechnology",
        shortName: "B.Sc. Biotech"
    }),

    Object.freeze({
        id: "bsc-microbiology",
        name: "B.Sc. Microbiology",
        shortName: "B.Sc. Microbiology"
    }),

    Object.freeze({
        id: "be-biotechnology",
        name: "B.E. Biotechnology",
        shortName: "B.E. Biotech"
    }),

    Object.freeze({
        id: "be-cse",
        name: "B.E. Computer Science and Engineering (CSE)",
        shortName: "B.E. CSE"
    }),

    Object.freeze({
        id: "be-aerospace",
        name: "B.E. Aerospace Engineering",
        shortName: "B.E. Aerospace"
    })

]);


/* 02. SUPPORTED SEMESTERS */

export const ACADEMIC_SEMESTERS = Object.freeze([

    "1",
    "2",
    "3",
    "4"

]);


/* 03. CONTENT CATEGORIES */

export const CONTENT_CATEGORIES = Object.freeze([

    Object.freeze({
        id: "notes",
        name: "Digital Notes",
        studentSection: "notes"
    }),

    Object.freeze({
        id: "pyq",
        name: "PYQs",
        studentSection: "pyq"
    }),

    Object.freeze({
        id: "mst",
        name: "MST Important Questions",
        studentSection: "mst"
    }),

    Object.freeze({
        id: "end",
        name: "End-Sem Important Questions",
        studentSection: "end"
    }),

    Object.freeze({
        id: "practical",
        name: "Practical Experiments",
        studentSection: "practical"
    }),

    Object.freeze({
        id: "viva",
        name: "Viva Questions",
        studentSection: "practical"
    })

]);


/* 04. CONTENT ACCESS LEVELS */

export const CONTENT_ACCESS = Object.freeze([

    Object.freeze({
        id: "free",
        name: "Free Access"
    }),

    Object.freeze({
        id: "premium",
        name: "Premium Access"
    })

]);


/* 05. ACADEMIC LIMITS */

export const ACADEMIC_LIMITS = Object.freeze({

    subjectName: 120,

    subjectCode: 30,

    subjectDescription: 1000,

    unitTitle: 150,

    unitDescription: 1500,

    maximumUnitNumber: 30,

    contentTitle: 200,

    contentDescription: 2000,

    contentBody: 20000,

    notificationTitle: 150,

    notificationMessage: 2000

});


/* 06. FIND COURSE BY ID */

export function getCourseById(courseId) {

    return ACADEMIC_COURSES.find(

        course => course.id === courseId

    ) || null;

}


/* 07. FIND COURSE BY EXISTING PROFILE NAME */

export function getCourseByName(courseName) {

    return ACADEMIC_COURSES.find(

        course => course.name === courseName

    ) || null;

}


/* 08. VALIDATE COURSE ID */

export function isValidCourseId(courseId) {

    return getCourseById(courseId) !== null;

}


/* 09. VALIDATE SEMESTER */

export function isValidSemester(semester) {

    return typeof semester === "string" &&

        ACADEMIC_SEMESTERS.includes(semester);

}


/* 10. VALIDATE CONTENT CATEGORY */

export function isValidCategory(category) {

    return CONTENT_CATEGORIES.some(

        item => item.id === category

    );

}


/* 11. VALIDATE CONTENT ACCESS */

export function isValidAccess(access) {

    return CONTENT_ACCESS.some(

        item => item.id === access

    );

}


/* 12. GET CONTENT CATEGORY DETAILS */

export function getCategory(categoryId) {

    return CONTENT_CATEGORIES.find(

        item => item.id === categoryId

    ) || null;

}


/* 13. VALIDATE ACADEMIC CONTEXT */

export function isValidAcademicContext(

    courseId,

    semester

) {

    return isValidCourseId(courseId) &&

        isValidSemester(semester);

}


/* 14. MAP EXISTING STUDENT PROFILE */

export function getStudentAcademicContext(profile) {

    if (!profile) {

        return null;

    }

    const course = getCourseByName(profile.course);

    if (

        !course ||

        !isValidSemester(profile.sem)

    ) {

        return null;

    }

    return Object.freeze({

        courseId: course.id,

        courseName: course.name,

        semester: profile.sem

    });

}


/* 15. VALIDATE UNIT NUMBER */

export function isValidUnitNumber(number) {

    return Number.isInteger(number) &&

        number >= 1 &&

        number <= ACADEMIC_LIMITS.maximumUnitNumber;

}


/* 16. NORMALISE TEXT INPUT */

export function normalizeAcademicText(value) {

    if (typeof value !== "string") {

        return "";

    }

    return value

        .trim()

        .replace(/\s+/g, " ");

}


/* 17. VALIDATE REQUIRED TEXT */

export function isValidRequiredText(value, maximum) {

    if (typeof value !== "string") {

        return false;

    }

    const text = value.trim();

    return text.length > 0 &&

        text.length <= maximum;

}


/* 18. VALIDATE OPTIONAL TEXT */

export function isValidOptionalText(value, maximum) {

    return typeof value === "string" &&

        value.length <= maximum;

}


/* =========================================================
   END — NOTESMATE SHARED ACADEMIC CONFIGURATION
========================================================= */
