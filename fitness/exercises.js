'use strict';
const mayo=(slug,id)=>`https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/${slug}/vid-${id}`;
const yt=id=>`https://www.youtube.com/watch?v=${id}`;
const ex={
chest:{name:'Πιέσεις στήθους με αλτήρες',sets:3,reps:'10–12',weight:6,rest:90,unit:'κιλά ανά χέρι',gymStart:'Δοκιμή: 6 κιλά ανά χέρι',video:mayo('chest-press','20084677'),hint:'Ίσιος πάγκος, πέλματα σταθερά. Ξεκίνα δοκιμαστικά με 6 κιλά ανά χέρι. Αν στο τέλος του σετ έχεις ακόμη 2–3 καθαρές επαναλήψεις, κράτα αυτό το βάρος.'},
cable:{name:'Όρθια κωπηλατική στην τροχαλία',sets:3,reps:'12',weight:'',rest:90,unit:'ένδειξη κιλών',video:'https://ie.physitrack.com/home-exercise-video/cable-machine-rowing-in-standing',hint:'Τράβηγμα προς τον κορμό, αγκώνες πίσω. Μείωσε αν χρειάζεται να γέρνεις. Έλεγξε το ύψος με τον γυμναστή.'},
curl:{name:'Κάμψεις δικεφάλων με αλτήρες',sets:2,reps:'10–12 ανά χέρι',weight:6,rest:75,unit:'κιλά ανά χέρι',video:mayo('biceps-curl','20084675'),hint:'Δοκιμή 6 κιλά ανά χέρι, ή λιγότερα αν χρειάζεται. Παλάμες προς τα πάνω, αγκώνες στα πλευρά, χωρίς φόρα.'},
tri:{name:'Τρικέφαλοι στην τροχαλία',sets:2,reps:'12',weight:'',rest:75,unit:'ένδειξη κιλών',video:'https://www.fittr.com/exercise-video/cable-pushdown-with-rope-attachment-2/',hint:'Ελαφριά αντίσταση με περίπου 3 επαναλήψεις περιθώριο. Τροχαλία ψηλά, αγκώνες στα πλευρά. Διάλεξε ξεχωριστά το φορτίο από την κωπηλατική.'},
dead:{name:'Dead bug · κοιλιακοί',sets:2,reps:'6 ανά πλευρά',weight:0,rest:60,unit:'χωρίς πρόσθετο βάρος',video:yt('c_rVXFHT4MU'),hint:'Στρώμα στο πάτωμα, ανάσκελα με γόνατα λυγισμένα. Για πιο εύκολη αρχή κράτα τα χέρια ακίνητα και κατέβασε μία φτέρνα τη φορά. Κεφάλι και ώμοι μένουν κάτω. Μίκρυνε την κίνηση αν η μέση ξεκολλάει. Μέτρα τις επαναλήψεις ανά πλευρά.'},
bird:{name:'Bird dog · σταθερότητα κορμού',sets:2,reps:'6 ανά πλευρά',weight:0,rest:60,unit:'χωρίς πρόσθετο βάρος',video:yt('ZdAHe9_HeEw'),hint:'Στα τέσσερα, αντίθετο χέρι και πόδι. Κράτα τη λεκάνη σταθερή χωρίς να σηκώνεις ψηλά το πόδι.'},
press:{name:'Πρέσα ποδιών',sets:3,reps:'12',weight:'',rest:120,unit:'ρύθμιση κιλών',video:mayo('leg-press','20084684'),hint:'Ζήτησε αρχική ρύθμιση και έλεγχο ασφαλειών. Το άδειο μηχάνημα μπορεί να έχει σημαντική αντίσταση. Λεκάνη στηριγμένη, χωρίς απότομο κλείδωμα γονάτων. Το βίντεο δείχνει παρόμοιο μοντέλο.'},
legcurl:{name:'Κάμψεις μηριαίων ξαπλωμένος',sets:2,reps:'12',weight:'',rest:90,unit:'ρύθμιση κιλών',video:mayo('lying-hamstring-curl','20084689'),hint:'Χαμηλή αντίσταση. Μαξιλάρι χαμηλά πίσω από την κνήμη, λίγο πάνω από τη φτέρνα. Η λεκάνη μένει κάτω.'},
ext:{name:'Εκτάσεις γονάτων καθιστός',sets:2,reps:'12',weight:'',rest:90,unit:'ρύθμιση κιλών',video:mayo('knee-extension','20084686'),hint:'Πολύ ελαφριά αντίσταση. Ο γυμναστής ελέγχει άξονα γόνατος και μαξιλάρι. Ομαλή κίνηση, χωρίς κλωτσιά.'},
bridge:{name:'Γέφυρα γλουτών',sets:2,reps:'12–15',weight:0,rest:60,unit:'χωρίς πρόσθετο βάρος',video:'https://us.physitrack.com/home-exercise-video/glute-bridge-on-floor',hint:'Στο στρώμα, σήκωσε τη λεκάνη με τους γλουτούς. Χωρίς υπερέκταση στη μέση.'},
calf:{name:'Άρσεις γάμπας με στήριξη',sets:2,reps:'12',weight:0,rest:60,unit:'χωρίς πρόσθετο βάρος',video:'https://www.muscleandstrength.com/exercises/floor-calf-raise.html',hint:'Δύο πόδια σε επίπεδο πάτωμα, σταθερή στήριξη, χωρίς αναπηδήσεις. Κράτησε ελαφρά ένα σταθερό στήριγμα για ισορροπία.'},
row:{name:'Κωπηλατική με έναν αλτήρα σε πάγκο',sets:3,reps:'10–12 ανά πλευρά',weight:'',rest:90,unit:'κιλά στον αλτήρα',video:'https://www.muscleandstrength.com/exercises/one-arm-dumbbell-row.html',hint:'Ξεκίνα με εύκολη αντίσταση. Αν δεν μένει σταθερός ο κορμός, μείωσε βάρος. Ένα χέρι και γόνατο στον πάγκο, αγκώνας προς το ισχίο. Το διάλειμμα ακολουθεί και τις δύο πλευρές.'},
hammer:{name:'Σφυριά · δικέφαλοι με ουδέτερη λαβή',sets:2,reps:'10–12 ανά χέρι',weight:6,rest:75,unit:'κιλά ανά χέρι',video:'https://www.muscleandstrength.com/exercises/standing-hammer-curl.html',hint:'Δοκιμή 6 κιλά ανά χέρι, ή λιγότερα αν χρειάζεται. Παλάμες αντικριστές, αγκώνες κοντά στα πλευρά, χωρίς κούνημα κορμού.'},
pulldown:{name:'Έλξεις στην ψηλή τροχαλία',sets:2,reps:'12',weight:'',rest:90,unit:'ένδειξη κιλών',video:'https://cdn.muscleandstrength.com/exercises/wide-grip-pull-down',hint:'Με ελαφριά αντίσταση, τράβα τη λαβή προς το πάνω μέρος του στήθους, όχι πίσω από τον αυχένα. Κράτα τον κορμό σταθερό.'},
lateral:{name:'Πλάγιες άρσεις με αλτήρες',sets:2,reps:'12',weight:'',rest:75,unit:'κιλά ανά χέρι',video:'https://www.muscleandstrength.com/exercises/dumbbell-lateral-raise.html',hint:'Διάλεξε ελαφριά βαράκια. Σήκωσε τα χέρια στα πλάγια με λίγο λυγισμένους αγκώνες, μέχρι εκεί που νιώθεις άνετα και χωρίς φόρα.'},
crunch:{name:'Κλασικοί κοιλιακοί στο στρώμα',sets:3,reps:'15',weight:0,rest:60,unit:'χωρίς πρόσθετο βάρος',video:mayo('abdominal-crunch','20084664'),hint:'Γόνατα λυγισμένα και πέλματα στο πάτωμα. Ανασήκωσε λίγο τις ωμοπλάτες και κατέβα αργά. Μην τραβάς τον αυχένα.'},
tridb:{name:'Τρικέφαλοι με αλτήρα στον πάγκο',sets:3,reps:'15 ανά χέρι',weight:'',rest:75,unit:'κιλά ανά χέρι',video:mayo('triceps-extension','20084676'),hint:'Ξάπλωσε στον πάγκο. Κράτα τον βραχίονα σταθερό και λύγισε αργά μόνο τον αγκώνα.'},
squat:{name:'Καθίσματα χωρίς βάρος',sets:3,reps:'15',weight:0,rest:75,unit:'χωρίς πρόσθετο βάρος',video:mayo('squat','20084663'),hint:'Πάτησε σταθερά και κατέβα μόνο όσο σε βολεύει, χωρίς πόνο.'}
};
const fitSets=3, fitReps=15;
const fitCoreChoices=['dead','crunch','bird'];
const days=[
 {name:'Δευτέρα',title:'Χέρια & πάνω σώμα',desc:'Έμφαση σε δικέφαλους και τρικέφαλους, μαζί με στήθος και πλάτη',ids:['chest','cable','curl','tri','hammer','tridb'],optional:['pulldown','dead']},
 {name:'Τετάρτη',title:'Πόδια & κορμός',desc:'Μηχανήματα, γλουτοί, γάμπες και κορμός',ids:['press','legcurl','ext','bridge','calf','dead'],optional:['squat','bird']},
 {name:'Παρασκευή',title:'Πλάτη & χέρια',desc:'Πάγκος, αλτήρες και σταθερότητα κορμού',ids:['row','chest','hammer','tri','bird','dead'],optional:['pulldown','lateral']}
];

const fitMoreVideos={
  "chest": [
    [
      "https://www.muscleandstrength.com/exercises/dumbbell-bench-press.html",
      "Ίδια κίνηση",
      "Δεύτερη επίδειξη στον ίσιο πάγκο"
    ],
    [
      "https://www.muscleandstrength.com/exercises/palms-in-dumbbell-bench-press.html",
      "Παραλλαγή",
      "Παλάμες αντικριστά"
    ]
  ],
  "cable": [
    [
      "https://www.muscleandstrength.com/exercises/seated-row.html",
      "Παραλλαγή",
      "Καθιστός στην τροχαλία"
    ],
    [
      "https://www.muscleandstrength.com/exercises/one-arm-cable-row.html",
      "Παραλλαγή",
      "Καθιστός, ένα χέρι τη φορά"
    ]
  ],
  "curl": [
    [
      "https://www.muscleandstrength.com/exercises/incline-dumbbell-curl.html",
      "Παραλλαγή",
      "Καθιστός σε επικλινή πάγκο"
    ]
  ],
  "tri": [
    [
      "https://www.muscleandstrength.com/exercises/rope-tricep-extension.html",
      "Ίδια κίνηση",
      "Δεύτερη επίδειξη με σχοινί"
    ],
    [
      "https://www.muscleandstrength.com/exercises/tricep-extension.html",
      "Παραλλαγή",
      "Με ίσια λαβή αντί για σχοινί"
    ]
  ],
  "dead": [
    [
      "https://uk.physitrack.com/home-exercise-video/dead-bugs",
      "Ίδια κίνηση",
      "Εναλλάξ αντίθετο χέρι και πόδι"
    ]
  ],
  "bird": [
    [
      "https://ca.physitrack.com/home-exercise-video/bird-dog-4-point-kneeling",
      "Ίδια κίνηση",
      "Δεύτερη επίδειξη στα τέσσερα"
    ]
  ],
  "press": [
    [
      "https://www.muscleandstrength.com/exercises/45-degree-leg-press.html",
      "Άλλο μηχάνημα",
      "Πρέσα με κλίση 45°"
    ]
  ],
  "legcurl": [
    [
      "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/seated-hamstring-curl/vid-20084685",
      "Παραλλαγή",
      "Καθιστός σε μηχάνημα"
    ],
    [
      "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/hamstring-curl/vid-20084673",
      "Παραλλαγή",
      "Όρθιος με λάστιχο"
    ]
  ],
  "ext": [
    [
      "https://www.muscleandstrength.com/exercises/leg-extension.html",
      "Ίδια κίνηση",
      "Δεύτερη επίδειξη στο μηχάνημα"
    ]
  ],
  "bridge": [
    [
      "https://us.physitrack.com/home-exercise-video/isometric-glute-bridge-hold",
      "Παραλλαγή",
      "Γέφυρα με κράτημα ψηλά"
    ]
  ],
  "calf": [
    [
      "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/calf-raise/vid-20084681",
      "Παραλλαγή",
      "Με αλτήρα, μόνο αφού βρεις σταθερότητα"
    ]
  ],
  "row": [
    [
      "https://www.muscleandstrength.com/node/48713",
      "Παραλλαγή",
      "Με στήθος στηριγμένο σε επικλινή πάγκο"
    ]
  ],
  "hammer": [
    [
      "https://www.muscleandstrength.com/exercises/seated-hammer-curl.html",
      "Παραλλαγή",
      "Καθιστός στον πάγκο"
    ]
  ],
  "pulldown": [
    [
      "https://www.muscleandstrength.com/node/3684",
      "Παραλλαγή",
      "Πιο κλειστή λαβή"
    ],
    [
      "https://www.muscleandstrength.com/videos/how-to-perfect-your-lat-pull-down",
      "Τεχνική",
      "Ρύθμιση σώματος και έλεγχος της κίνησης"
    ]
  ],
  "lateral": [
    [
      "https://www.muscleandstrength.com/exercises/seated-dumbbell-lateral-raise.html",
      "Παραλλαγή",
      "Καθιστός"
    ],
    [
      "https://www.muscleandstrength.com/exercises/one-arm-dumbbell-lateral-raise.html",
      "Παραλλαγή",
      "Ένα χέρι τη φορά"
    ]
  ],
  "crunch": [
    [
      "https://www.muscleandstrength.com/exercises/floor-crunch-legs-on-bench.html",
      "Παραλλαγή",
      "Ανάσκελα, με γάμπες σε πάγκο"
    ]
  ],
  "tridb": [
    [
      "https://www.muscleandstrength.com/node/4087",
      "Ίδια κίνηση",
      "Δεύτερη επίδειξη, με έναν αλτήρα"
    ],
    [
      "https://www.muscleandstrength.com/node/4085",
      "Παραλλαγή",
      "Με δύο αλτήρες"
    ]
  ],
  "squat": [
    [
      "https://www.muscleandstrength.com/exercises/bodyweight-squat.html",
      "Παραλλαγή",
      "Χωρίς βάρος, με χέρια κοντά στο κεφάλι"
    ]
  ]
};
