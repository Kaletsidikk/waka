'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Locale = 'en' | 'am';

const dictionaries = {
  en: {
    brand: {
      name: 'WAKA',
      amharic: 'ዋካ',
      tagline: 'Ethiopian Orthodox Tewahedo Cultural & Digital Education Platform',
      educationPortal: 'Education Portal',
    },
    common: {
      signIn: 'Sign In',
      signOut: 'Sign Out',
      changePassword: 'Change Password',
      setPassword: 'Set Password',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      edit: 'Edit',
      cancel: 'Cancel',
      close: 'Close',
      dismiss: 'Dismiss',
      delete: 'Delete',
      open: 'Open',
      play: 'Play',
      loading: 'Loading...',
      never: 'Never',
      yes: 'Yes',
      no: 'No',
      currentPassword: 'Current Password',
      newPassword: 'New Password',
      updatePassword: 'Update Password',
      updating: 'Updating...',
      passwordUpdated: 'Password updated. Other active sessions have been signed out.',
      min8Chars: 'Minimum 8 characters',
      email: 'Email',
      fullName: 'Full Name',
      status: 'Status',
      actions: 'Actions',
      subject: 'Subject',
      teacher: 'Teacher',
      student: 'Student',
      students: 'Students',
      department: 'Department',
      departments: 'Departments',
      enrolled: 'Enrolled',
      enroll: 'Enroll',
      enrolling: 'Enrolling...',
    },
    landing: {
      navDisciplines: 'Disciplines',
      navApproach: 'Approach',
      heroEyebrow: 'Ethiopian Orthodox Tewahdo Church Education',
      heroTitle: 'Timeless sacred learning, taught face to face.',
      heroBody:
        'WAKA is a quiet digital sanctuary where Ethiopian Orthodox Tewahedo teachers and students gather for live, personal instruction—with every lesson privately preserved for continued study.',
      enterSchool: 'Enter the School',
      exploreDisciplines: 'Explore the disciplines',
      curriculumEyebrow: 'Curriculum',
      curriculumTitle: 'Six Pillars of Study',
      curriculumSubtitle:
        'Structured departments guided by qualified Memhiran, uniting classical oral pedagogy with attentive personal review.',
      disciplines: [
        {
          ethiopic: 'ዜማ',
          name: 'Zema',
          description:
            'Sacred liturgical chant and modal melodies preserved across centuries of oral and written tradition.',
        },
        {
          ethiopic: 'አቋቋም',
          name: 'Akuakuam',
          description:
            'Liturgical movement, staff rhythm, and choral coordination uniting chant with Kebero and Tsenatsil.',
        },
        {
          ethiopic: 'ቅኔ',
          name: 'Kine',
          description:
            'Classical Ge’ez poetry, layered symbolism, and contemplative composition taught through direct mentorship.',
        },
        {
          ethiopic: 'ቅዳሴ',
          name: 'Kidase',
          description:
            'The order, cadence, and reverence of the Divine Liturgy practiced with guidance from experienced Memhiran.',
        },
        {
          ethiopic: 'የቃል ትምህርት',
          name: 'Yekal Timhert',
          description:
            'Oral scripture, liturgical prayers, and foundational theological memorization in quiet, focused sessions.',
        },
        {
          ethiopic: 'ንዋያተ ዜማ',
          name: 'Sacred Instruments',
          description:
            'One-to-one instruction in Begena, Kebero, and Tsenatsil with unhurried audio fidelity.',
        },
      ],
      approachEyebrow: 'Approach',
      approachTitle: 'Built for stillness, trust, and continuity.',
      pillars: [
        {
          number: '01',
          title: 'Intimate Mentorship',
          body: 'Lessons are kept strictly one-to-one or in small circles of up to three students, honoring the personal bond between Memhir and Temari.',
        },
        {
          number: '02',
          title: 'Unhurried Live Classrooms',
          body: 'Authorized, distraction-free video rooms tuned to preserve natural chanting and instrument resonance without aggressive noise filtering.',
        },
        {
          number: '03',
          title: 'Private Archival Library',
          body: 'Every session is recorded automatically and stored privately for enrolled students and teachers to revisit with care.',
        },
      ],
    },
    login: {
      welcomeBack: 'Welcome back',
      subtitle: 'Sign in with your school credentials to continue.',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      submit: 'Sign In to WAKA',
      submitting: 'Signing in...',
      continueWithGoogle: 'Continue with Google',
      pendingApproval:
        'Your Google account has been registered and is pending administrator approval. Please check back once activated.',
      serverError: 'Unable to reach the server. Please try again.',
    },
    admin: {
      subtitlePrefix: 'Administration',
      registerUser: '+ Register User',
      loading: 'Loading WAKA Administration...',
      stats: {
        totalUsers: 'Total Users',
        active: 'Active',
        suspended: 'Suspended',
        teachers: 'Teachers',
        students: 'Students',
      },
      tabs: {
        users: 'User Management',
        academics: 'Departments & Enrollments',
        scheduling: 'Class Scheduling',
        recordings: 'Recordings',
        materials: 'Materials',
        audit: 'Audit Logs',
      },
      users: {
        searchPlaceholder: 'Search by name or email...',
        allRoles: 'All Roles',
        allStatuses: 'All Statuses',
        colUser: 'User',
        colRoles: 'Roles',
        colStatus: 'Status',
        colSessions: 'Active Sessions',
        colLastLogin: 'Last Login',
        revokeSessions: 'Revoke Sessions',
        suspend: 'Suspend',
        activate: 'Activate',
        empty: 'No users match the current filter.',
        registerTitle: 'Register New User',
        tempPassword: 'Temporary Password',
        rolesLabel: 'Roles',
        createUser: 'Create User',
        creating: 'Creating...',
      },
      academics: {
        addSubject: 'Add Subject',
        selectDept: 'Select department...',
        subjectPlaceholder: 'e.g., Tsome Diggua / Begena I',
        assignTeacherTitle: 'Assign Teacher to Dept',
        selectTeacher: 'Select teacher...',
        assignTeacherBtn: 'Assign Teacher',
        enrollStudentTitle: 'Enroll Student',
        selectStudent: 'Select student...',
        selectSubject: 'Select subject...',
        assignTeacherSelect: 'Assign teacher...',
        enrollBtn: 'Enroll Student',
        subjectsLabel: 'Subjects:',
        teachersLabel: 'Teachers:',
        noneYet: 'None yet',
        noneAssigned: 'None assigned',
        activeEnrollments: 'Active Student Enrollments',
        noEnrollments: 'No student enrollments yet.',
      },
      scheduling: {
        title: 'Schedule New Lesson',
        dateTime: 'Date & Time',
        type: 'Type',
        minutes: 'Minutes',
        oneToOne: '1-to-1',
        group: 'Group (≤3)',
        enrolledStudents: 'Enrolled Students',
        selected: 'selected',
        selectSubjectFirst: 'Select a subject first.',
        noEnrolledInSubject: 'No students are enrolled in this subject yet.',
        scheduleBtn: 'Schedule Lesson',
        scheduling: 'Scheduling...',
        colDateDuration: 'Date & Duration',
        monitorLive: 'Monitor Live',
        empty: 'No classes scheduled yet.',
      },
      recordings: {
        failedAlert: 'Alert: recording(s) failed and require administrator review.',
        colSubjectTeacher: 'Subject & Teacher',
        colDuration: 'Duration',
        colPublished: 'Published',
        colFinalized: 'Finalized',
        empty: 'No classroom recordings yet.',
      },
      materials: {
        titlePlaceholder: 'Material title (e.g. Zema Notes PDF)',
        uploadBtn: 'Upload Material',
        uploading: 'Uploading...',
        colTitle: 'Title',
        colType: 'Type',
        colUploadedBy: 'Uploaded By',
        empty: 'No learning materials uploaded yet.',
      },
      audit: {
        colTime: 'Time',
        colAction: 'Action',
        colActor: 'Actor',
        colIp: 'IP Address',
        colDetails: 'Details',
        empty: 'No audit events recorded yet.',
      },
    },
    teacher: {
      portalTitle: 'Memhir · Teacher Portal',
      loading: 'Loading WAKA Teacher Portal...',
      stats: {
        assignedStudents: 'Assigned Students',
        todayLessons: "Today's Lessons",
        upcomingLessons: 'Upcoming Lessons',
        recordings: 'Recordings',
      },
      tabs: {
        lessons: 'Lessons & Timetable',
        students: 'Assigned Students',
        resources: 'Recordings & Materials',
      },
      todayClasses: "Today's Classes",
      upcomingClasses: 'Upcoming Classes',
      pastClasses: 'Past Classes',
      emptyToday: 'No classes scheduled for today.',
      emptyUpcoming: 'No upcoming classes scheduled.',
      emptyPast: 'No past classes yet.',
      startClassroom: 'Start Classroom',
      rejoinClassroom: 'Rejoin Classroom',
      noStudents: 'No students assigned yet.',
      classRecordings: 'Class Recordings',
      noRecordings: 'No recordings available yet.',
      schoolMaterials: 'School Learning Materials',
      noMaterials: 'No materials uploaded yet.',
    },
    student: {
      portalTitle: 'Temari · Student Portal',
      loading: 'Loading WAKA Student Portal...',
      stats: {
        enrolledSubjects: 'Enrolled Subjects',
        upcomingLessons: 'Upcoming Lessons',
        pastLessons: 'Past Lessons',
        availableRecordings: 'Available Recordings',
      },
      tabs: {
        timetable: 'My Timetable',
        enroll: 'Course Catalog',
        recordings: 'Recordings',
        materials: 'Learning Materials',
      },
      upcomingTitle: 'Upcoming & Live Lessons',
      refreshStatus: 'Refresh Status',
      noUpcoming: 'No upcoming lessons scheduled.',
      joinLive: 'Join Live Classroom',
      waitingTeacher: 'Time arrived — waiting for teacher',
      enrolledCoursesTitle: 'My Enrolled Courses',
      enrollPrompt: '+ Enroll in a Subject',
      noCourses: 'Not enrolled in any subjects yet. Open the Course Catalog tab to enroll.',
      pastLessonsTitle: 'Past Lessons',
      noSubjectsInDept: 'No subjects added to this department yet.',
      noTeachersYet: 'No teachers available yet',
      pastRecordingsTitle: 'Past Class Recordings',
      noRecordings: 'No published recordings available yet.',
      watchRecording: 'Watch Recording',
      materialsTitle: 'School Learning Materials',
      noMaterials: 'No learning materials available for your enrolled subjects yet.',
      openMaterial: 'Open Material',
    },
    classroom: {
      authorizing: 'Authorizing WAKA classroom session...',
      lessonCompleted: 'Lesson Completed',
      accessDenied: 'Classroom Access Denied',
      returnPortal: 'Return to Portal',
      startRecording: '● Start Recording',
      stopRecording: '■ Stop & Save Recording',
      endLesson: 'End Lesson',
      leave: 'Leave',
      uploadingRecording: 'Uploading recording...',
      recordingSaved: 'Recording saved & finalized.',
      recordingFailed: 'Recording upload failed — administrator alerted.',
      devModeBadge: 'Local Dev Mode (8x8 JaaS Not Configured)',
      devModeTitle: 'Classroom Authorized & Live',
      videoExpires: 'Private signed playback link (expires in 15 minutes)',
      generatingLink: 'Generating secure playback link...',
    },
  },
  am: {
    brand: {
      name: 'WAKA',
      amharic: 'ዋካ',
      tagline: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ባህላዊ እና ዲጂታል የትምህርት መድረክ',
      educationPortal: 'የትምህርት መግቢያ',
    },
    common: {
      signIn: 'ግባ',
      signOut: 'ውጣ',
      changePassword: 'የይለፍ ቃል ቀይር',
      setPassword: 'የይለፍ ቃል አዘጋጅ',
      saveChanges: 'ለውጦችን አስቀምጥ',
      saving: 'በማስቀመጥ ላይ...',
      edit: 'አስተካክል',
      cancel: 'ሰርዝ',
      close: 'ዝጋ',
      dismiss: 'ዝጋ',
      delete: 'አጥፋ',
      open: 'ክፈት',
      play: 'አጫውት',
      loading: 'በመጫን ላይ...',
      never: 'መቼም',
      yes: 'አዎ',
      no: 'አይ',
      currentPassword: 'የአሁኑ የይለፍ ቃል',
      newPassword: 'አዲስ የይለፍ ቃል',
      updatePassword: 'የይለፍ ቃል አዘምን',
      updating: 'በማዘመን ላይ...',
      passwordUpdated: 'የይለፍ ቃል ተዘምኗል። ሌሎች ክፍት ክፍለ-ጊዜዎች ተዘግተዋል።',
      min8Chars: 'ቢያንስ 8 ቁምፊዎች',
      email: 'ኢሜይል',
      fullName: 'ሙሉ ስም',
      status: 'ሁኔታ',
      actions: 'ተግባራት',
      subject: 'የትምህርት ዓይነት',
      teacher: 'መምህር',
      student: 'ተማሪ',
      students: 'ተማሪዎች',
      department: 'ክፍለ ትምህርት',
      departments: 'ክፍለ ትምህርቶች',
      enrolled: 'ተመዝግቧል',
      enroll: 'ተመዝገብ',
      enrolling: 'በመመዝገብ ላይ...',
    },
    landing: {
      navDisciplines: 'ትምህርቶች',
      navApproach: 'አቀራረብ',
      heroEyebrow: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን ትምህርት',
      heroTitle: 'ዘመናትን የተሻገረ ቅዱስ ትምህርት፣ ፊት ለፊት።',
      heroBody:
        'ዋካ የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ መምህራንና ተማሪዎች በቀጥታ እና በጥሞና የሚማሩበት፣ እያንዳንዱም ትምህርት በግል ማህደር ተቀምጦ ለቀጣይ ጥናት የሚያገለግል ሰላማዊ ዲጂታል መድረክ ነው።',
      enterSchool: 'ወደ ትምህርት ቤቱ ግባ',
      exploreDisciplines: 'የትምህርት ዘርፎችን ይመልከቱ',
      curriculumEyebrow: 'ሥርዓተ ትምህርት',
      curriculumTitle: 'ስድስቱ የትምህርት ምሰሶዎች',
      curriculumSubtitle:
        'በተመሰከረላቸው መምህራን የሚመሩ፣ የቀደመውን የቃል ትምህርት ከግል ክትትል ጋር የሚያጣምሩ ክፍሎች።',
      disciplines: [
        {
          ethiopic: 'ዜማ',
          name: 'ዜማ',
          description: 'ለዘመናት በቃልና በጽሑፍ የተጠበቀው የቅዱስ ያሬድ ዜማ እና የቤተ ክርስቲያን ዝማሬ።',
        },
        {
          ethiopic: 'አቋቋም',
          name: 'አቋቋም',
          description: 'የማኅሌት ሥርዓት፣ የመቋሚያ እና የጸናጽል-ከበሮ ቅንጅት ከቅዱስ ያሬድ ዜማ ጋር።',
        },
        {
          ethiopic: 'ቅኔ',
          name: 'ቅኔ',
          description: 'የግዕዝ ቋንቋ ጥበብ፣ ሰምና ወርቅ እና ጥልቅ መንፈሳዊ ምሥጢር በቀጥታ ምክክር።',
        },
        {
          ethiopic: 'ቅዳሴ',
          name: 'ቅዳሴ',
          description: 'የቅዳሴ ሥርዓት፣ ንባብ እና አቀራረብ ከልምድ ካላቸው መምህራን ጋር።',
        },
        {
          ethiopic: 'የቃል ትምህርት',
          name: 'የቃል ትምህርት',
          description: 'የጸሎት፣ የቅዱሳት መጻሕፍት እና የመሠረታዊ ሃይማኖት ትምህርት በጥሞና።',
        },
        {
          ethiopic: 'ንዋያተ ዜማ',
          name: 'ንዋያተ ዜማ',
          description: 'የበገና፣ የከበሮ እና የጸናጽል ትምህርት አንድ ለአንድ፣ የድምፅ ጥራትን በጠበቀ ሁኔታ።',
        },
      ],
      approachEyebrow: 'አቀራረብ',
      approachTitle: 'ለጥሞና፣ ለታማኝነት እና ለቀጣይነት የተገነባ።',
      pillars: [
        {
          number: '01',
          title: 'የቅርብ ምክክር',
          body: 'ትምህርቶች አንድ ለአንድ ወይም እስከ ሦስት ተማሪዎች ባሉት ትንሽ ቡድን ይሰጣሉ፤ ይህም የመምህርና የተማሪን የቅርብ ግንኙነት ይጠብቃል።',
        },
        {
          number: '02',
          title: 'ያልተጣደፈ የቀጥታ ክፍል',
          body: 'የተፈቀደላቸው ተሳታፊዎች ብቻ የሚገቡበት፣ የዜማና የበገና ድምፅ ሳይበላሽ የሚተላለፍበት ሰላማዊ የመማሪያ ክፍል።',
        },
        {
          number: '03',
          title: 'የግል መዝገብ ቤት',
          body: 'እያንዳንዱ ክፍለ-ጊዜ በራሱ ተቀርጾ ለተመዘገቡ ተማሪዎችና መምህራን ብቻ ለክለሳ ይቀመጣል።',
        },
      ],
    },
    login: {
      welcomeBack: 'እንኳን በደህና መጡ',
      subtitle: 'ለመቀጠል በትምህርት ቤቱ መለያዎ ይግቡ።',
      emailLabel: 'ኢሜይል አድራሻ',
      passwordLabel: 'የይለፍ ቃል',
      submit: 'ወደ ዋካ ግባ',
      submitting: 'በመግባት ላይ...',
      continueWithGoogle: 'በ Google ይቀጥሉ',
      pendingApproval:
        'የ Google መለያዎ ተመዝግቧል፤ የአስተዳዳሪ ፈቃድ በመጠባበቅ ላይ ነው። ከነቃ በኋላ መግባት ይችላሉ።',
      serverError: 'አገልጋዩን ማግኘት አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
    },
    admin: {
      subtitlePrefix: 'አስተዳደር',
      registerUser: '+ ተጠቃሚ መዝግብ',
      loading: 'የዋካ አስተዳደር በመጫን ላይ...',
      stats: {
        totalUsers: 'ጠቅላላ ተጠቃሚዎች',
        active: 'ንቁ',
        suspended: 'የታገዱ',
        teachers: 'መምህራን',
        students: 'ተማሪዎች',
      },
      tabs: {
        users: 'የተጠቃሚዎች አስተዳደር',
        academics: 'ክፍለ ትምህርቶች እና ምዝገባ',
        scheduling: 'የክፍል መርሐ-ግብር',
        recordings: 'ቅጂዎች',
        materials: 'መማሪያ ቁሳቁሶች',
        audit: 'የደህንነት መዝገብ',
      },
      users: {
        searchPlaceholder: 'በስም ወይም በኢሜይል ፈልግ...',
        allRoles: 'ሁሉም ሚናዎች',
        allStatuses: 'ሁሉም ሁኔታዎች',
        colUser: 'ተጠቃሚ',
        colRoles: 'ሚናዎች',
        colStatus: 'ሁኔታ',
        colSessions: 'ንቁ ክፍለ-ጊዜዎች',
        colLastLogin: 'የመጨረሻ መግቢያ',
        revokeSessions: 'ክፍለ-ጊዜ አቋርጥ',
        suspend: 'አግድ',
        activate: 'አንቃ',
        empty: 'ከማጣሪያው ጋር የሚዛመድ ተጠቃሚ የለም።',
        registerTitle: 'አዲስ ተጠቃሚ መዝግብ',
        tempPassword: 'ጊዜያዊ የይለፍ ቃል',
        rolesLabel: 'ሚናዎች',
        createUser: 'ተጠቃሚ ፍጠር',
        creating: 'በመፍጠር ላይ...',
      },
      academics: {
        addSubject: 'ትምህርት ጨምር',
        selectDept: 'ክፍለ ትምህርት ይምረጡ...',
        subjectPlaceholder: 'ምሳሌ፦ ጾመ ድጓ / በገና ፩',
        assignTeacherTitle: 'መምህር ወደ ክፍል መድብ',
        selectTeacher: 'መምህር ይምረጡ...',
        assignTeacherBtn: 'መምህር መድብ',
        enrollStudentTitle: 'ተማሪ መዝግብ',
        selectStudent: 'ተማሪ ይምረጡ...',
        selectSubject: 'ትምህርት ይምረጡ...',
        assignTeacherSelect: 'መምህር ይምረጡ...',
        enrollBtn: 'ተማሪ መዝግብ',
        subjectsLabel: 'ትምህርቶች፦',
        teachersLabel: 'መምህራን፦',
        noneYet: 'ገና የለም',
        noneAssigned: 'ገና አልተመደበም',
        activeEnrollments: 'ንቁ የተማሪ ምዝገባዎች',
        noEnrollments: 'ገና የተመዘገበ ተማሪ የለም።',
      },
      scheduling: {
        title: 'አዲስ ክፍል መርሐ-ግብር ያዝ',
        dateTime: 'ቀን እና ሰዓት',
        type: 'ዓይነት',
        minutes: 'ደቂቃዎች',
        oneToOne: '1-ለ-1',
        group: 'ቡድን (≤3)',
        enrolledStudents: 'የተመዘገቡ ተማሪዎች',
        selected: 'ተመርጧል',
        selectSubjectFirst: 'መጀመሪያ ትምህርት ይምረጡ።',
        noEnrolledInSubject: 'በዚህ ትምህርት የተመዘገበ ተማሪ የለም።',
        scheduleBtn: 'መርሐ-ግብር አስቀምጥ',
        scheduling: 'በማስቀመጥ ላይ...',
        colDateDuration: 'ቀን እና ቆይታ',
        monitorLive: 'በድብቅ ተከታተል',
        empty: 'ገና የተያዘ ክፍል የለም።',
      },
      recordings: {
        failedAlert: 'ማስጠንቀቂያ፦ ያልተሳኩ ቅጂዎች አሉ፤ የአስተዳዳሪ ግምገማ ያስፈልጋል።',
        colSubjectTeacher: 'ትምህርት እና መምህር',
        colDuration: 'ቆይታ',
        colPublished: 'ታትሟል',
        colFinalized: 'የተጠናቀቀበት',
        empty: 'ገና የክፍል ቅጂ የለም።',
      },
      materials: {
        titlePlaceholder: 'የቁሳቁስ ርዕስ (ምሳሌ፦ የዜማ ማስታወሻ PDF)',
        uploadBtn: 'ቁሳቁስ ጫን',
        uploading: 'በመጫን ላይ...',
        colTitle: 'ርዕስ',
        colType: 'ዓይነት',
        colUploadedBy: 'የጫነው',
        empty: 'ገና የተጫነ የመማሪያ ቁሳቁስ የለም።',
      },
      audit: {
        colTime: 'ሰዓት',
        colAction: 'ተግባር',
        colActor: 'ፈጻሚ',
        colIp: 'IP አድራሻ',
        colDetails: 'ዝርዝር',
        empty: 'ገና የተመዘገበ የደህንነት ክስተት የለም።',
      },
    },
    teacher: {
      portalTitle: 'መምህር · የመምህራን መግቢያ',
      loading: 'የዋካ መምህር መግቢያ በመጫን ላይ...',
      stats: {
        assignedStudents: 'የተመደቡ ተማሪዎች',
        todayLessons: 'የዛሬ ትምህርቶች',
        upcomingLessons: 'መጪ ትምህርቶች',
        recordings: 'ቅጂዎች',
      },
      tabs: {
        lessons: 'ትምህርቶች እና መርሐ-ግብር',
        students: 'የተመደቡ ተማሪዎች',
        resources: 'ቅጂዎች እና መማሪያዎች',
      },
      todayClasses: 'የዛሬ ክፍሎች',
      upcomingClasses: 'መጪ ክፍሎች',
      pastClasses: 'ያለፉ ክፍሎች',
      emptyToday: 'ለዛሬ የተያዘ ክፍል የለም።',
      emptyUpcoming: 'መጪ ክፍል የለም።',
      emptyPast: 'ያለፈ ክፍል የለም።',
      startClassroom: 'ክፍሉን ጀምር',
      rejoinClassroom: 'ወደ ክፍሉ ተመለስ',
      noStudents: 'ገና የተመደበ ተማሪ የለም።',
      classRecordings: 'የክፍል ቅጂዎች',
      noRecordings: 'ገና ቅጂ የለም።',
      schoolMaterials: 'የትምህርት ቤቱ መማሪያዎች',
      noMaterials: 'ገና የተጫነ መማሪያ የለም።',
    },
    student: {
      portalTitle: 'ተማሪ · የተማሪዎች መግቢያ',
      loading: 'የዋካ ተማሪ መግቢያ በመጫን ላይ...',
      stats: {
        enrolledSubjects: 'የተመዘገቡ ትምህርቶች',
        upcomingLessons: 'መጪ ትምህርቶች',
        pastLessons: 'ያለፉ ትምህርቶች',
        availableRecordings: 'ዝግጁ ቅጂዎች',
      },
      tabs: {
        timetable: 'የእኔ መርሐ-ግብር',
        enroll: 'ትምህርቶች',
        recordings: 'ቅጂዎች',
        materials: 'መማሪያ ቁሳቁሶች',
      },
      upcomingTitle: 'መጪ እና ቀጥታ ትምህርቶች',
      refreshStatus: 'ሁኔታ አድስ',
      noUpcoming: 'መጪ ትምህርት የለም።',
      joinLive: 'ቀጥታ ክፍል ግባ',
      waitingTeacher: 'ሰዓቱ ደርሷል — መምህሩ እስኪጀምሩ ይጠብቁ',
      enrolledCoursesTitle: 'የተመዘገብኩባቸው ትምህርቶች',
      enrollPrompt: '+ በትምህርት ተመዝገብ',
      noCourses: 'ገና በምንም ትምህርት አልተመዘገቡም። ለመመዝገብ የትምህርቶች ትርን ይክፈቱ።',
      pastLessonsTitle: 'ያለፉ ትምህርቶች',
      noSubjectsInDept: 'በዚህ ክፍለ ትምህርት ገና ትምህርት አልተመዘገበም።',
      noTeachersYet: 'ገና መምህር የለም',
      pastRecordingsTitle: 'ያለፉ የክፍል ቅጂዎች',
      noRecordings: 'ገና የታተመ ቅጂ የለም።',
      watchRecording: 'ቅጂውን ተመልከት',
      materialsTitle: 'የትምህርት ቤቱ መማሪያዎች',
      noMaterials: 'ለተመዘገቡባቸው ትምህርቶች ገና መማሪያ አልተጫነም።',
      openMaterial: 'ቁሳቁሱን ክፈት',
    },
    classroom: {
      authorizing: 'የዋካ ክፍል ፈቃድ በማረጋገጥ ላይ...',
      lessonCompleted: 'ትምህርቱ ተጠናቋል',
      accessDenied: 'የክፍል መግቢያ ተከልክሏል',
      returnPortal: 'ወደ መግቢያ ተመለስ',
      startRecording: '● ቀረጻ ጀምር',
      stopRecording: '■ ቀረጻ አቁም እና አስቀምጥ',
      endLesson: 'ትምህርቱን ጨርስ',
      leave: 'ውጣ',
      uploadingRecording: 'ቅጂው በመጫን ላይ ነው...',
      recordingSaved: 'ቅጂው ተቀምጦ ተጠናቋል።',
      recordingFailed: 'ቅጂውን መጫን አልተቻለም — ለአስተዳዳሪ ማሳወቂያ ተልኳል።',
      devModeBadge: 'የአካባቢ ሙከራ ሁኔታ (8x8 JaaS አልተዋቀረም)',
      devModeTitle: 'ክፍሉ ተፈቅዶ ቀጥታ ነው',
      videoExpires: 'የግል የተፈረመ መመልከቻ (በ15 ደቂቃ ውስጥ ያበቃል)',
      generatingLink: 'ደህንነቱ የተጠበቀ መመልከቻ በመፍጠር ላይ...',
    },
  },
} as const;

export type Dictionary = (typeof dictionaries)['en'];

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: dictionaries.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    const saved = window.localStorage.getItem('waka_lang');
    if (saved === 'am' || saved === 'en') {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    window.localStorage.setItem('waka_lang', next);
    document.documentElement.lang = next;
  }

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t: dictionaries[locale] as Dictionary,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

const DEPARTMENT_AMHARIC: Record<string, string> = {
  Zema: 'ዜማ',
  Akuakuam: 'አቋቋም',
  Kine: 'ቅኔ',
  Kidase: 'ቅዳሴ',
  'Yekal Timhert': 'የቃል ትምህርት',
  Instruments: 'ንዋያተ ዜማ',
};

export function translateDepartment(name: string, locale: Locale): string {
  if (locale === 'am') {
    return DEPARTMENT_AMHARIC[name] ?? name;
  }
  return name;
}

export function LanguageSwitcher({
  dark = false,
  verticalOnMobile = false,
}: {
  dark?: boolean;
  verticalOnMobile?: boolean;
}) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className={`inline-flex ${
        verticalOnMobile ? 'flex-col sm:flex-row' : 'flex-row'
      } items-center rounded-xl border p-0.5 text-xs font-semibold ${
        dark
          ? 'border-[#244C3A] bg-[#14201A] text-[#FAF8F2]'
          : 'border-[#E5DFD0] bg-[#FAF8F2] text-[#292D29]'
      }`}
      role="group"
      aria-label="Language selector"
    >
      <button
        type="button"
        onClick={() => setLocale('en')}
        className={`rounded-lg px-2.5 py-1 transition ${
          locale === 'en'
            ? 'bg-[#244C3A] text-[#FAF8F2]'
            : dark
              ? 'text-[#FAF8F2]/70 hover:text-white'
              : 'text-[#626862] hover:text-[#292D29]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale('am')}
        className={`rounded-lg px-2.5 py-1 transition ${
          locale === 'am'
            ? 'bg-[#244C3A] text-[#FAF8F2]'
            : dark
              ? 'text-[#FAF8F2]/70 hover:text-white'
              : 'text-[#626862] hover:text-[#292D29]'
        }`}
      >
        አማ
      </button>
    </div>
  );
}
