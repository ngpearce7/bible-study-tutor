import type { Season } from "./seasons";

export type MemoryReading = {
  reference: string;
  passage: string;
  context: string;
  question: string;
};

export type MemorySeason = { label: string; name: string; readings: MemoryReading[] };

export const memorySeasons: Record<Season, MemorySeason> = {
  advent: {
    label: "Advent", name: "Advent · The promised King",
    readings: [
      {
        reference: "Luke 1:31-33", passage: "Luke 1:26-38",
        context: "Gabriel tells Mary what to name her Son. His description of Jesus draws on God’s promise of an enduring royal house to David in 2 Samuel 7:12–16.",
        question: "Whose throne will Jesus receive, and what does Gabriel say about the duration of His reign?"
      },
      {
        reference: "Luke 1:45", passage: "Luke 1:39-45",
        context: "Elizabeth, filled with the Holy Spirit, greets Mary. The blessing concerns Mary’s trust in what the Lord has told her about this child.",
        question: "How do Elizabeth’s words about the mother of her Lord in verse 43 help identify the promise Mary believed?"
      },
      {
        reference: "Luke 1:46-49", passage: "Luke 1:46-56",
        context: "Mary answers Elizabeth’s blessing by praising God. Her song moves from His regard for her low position to His mercy towards Israel.",
        question: "Why does Mary expect future generations to call her blessed? Who receives the credit in verse 49?"
      },
      {
        reference: "Luke 1:76-77", passage: "Luke 1:67-80",
        context: "Zechariah turns from praising God for raising up a deliverer in David’s house to addressing his own son, John. John will prepare the Lord’s way.",
        question: "What will John help the people know, and how does verse 77 connect salvation with forgiveness?"
      }
    ]
  },
  christmas: {
    label: "Christmas", name: "Christmas · Good news of great joy",
    readings: [
      {
        reference: "Luke 2:10-11", passage: "Luke 2:1-20",
        context: "The angel speaks to frightened shepherds near Bethlehem. The announcement tells them who the child is before the sign tells them how to recognise Him.",
        question: "Which titles does the angel give the child? How do they shape the meaning of the good news?"
      },
      {
        reference: "Luke 2:29-32", passage: "Luke 2:21-40",
        context: "Simeon has waited for Israel’s consolation. In the temple he takes Jesus in his arms and addresses God, who had promised he would see the Messiah before dying.",
        question: "How does Simeon describe the significance of this child for both the Gentiles and Israel?"
      },
      {
        reference: "Matthew 1:21", passage: "Matthew 1:18-25",
        context: "An angel addresses Joseph as a son of David and explains Mary’s pregnancy. The instruction to name Jesus comes with an explanation of His mission.",
        question: "From what will Jesus save His people? How does Joseph respond to the angel’s instructions in verses 24–25?"
      },
      {
        reference: "John 1:14", passage: "John 1:1-18",
        context: "John has described the Word’s relationship with God before creation. Now he speaks as one of those who witnessed His glory and later names Jesus Christ in verse 17.",
        question: "Read verses 1–3 alongside verse 14. Who became flesh, and what did the witnesses see?"
      }
    ]
  },
  holyWeek: {
    label: "Holy Week", name: "Holy Week · The road to the cross",
    readings: [
      {
        reference: "Mark 12:29-31", passage: "Mark 12:28-34",
        context: "A scribe asks which commandment comes first. Jesus begins with Israel’s confession of the one God and joins love for God with love for one’s neighbour.",
        question: "What does the scribe say about these commands and sacrifices? How does Jesus assess his reply?"
      },
      {
        reference: "Mark 14:24", passage: "Mark 14:12-26",
        context: "During the Passover meal Jesus shares bread and a cup with the Twelve. He explains His approaching death in terms of covenant blood poured out for many.",
        question: "What has Jesus just given the disciples in verse 23? What future does He speak of in verse 25?"
      },
      {
        reference: "Mark 14:36", passage: "Mark 14:32-42",
        context: "In Gethsemane Jesus tells three disciples of His deep sorrow. Read His whole prayer together, including both His request and His submission to the Father.",
        question: "What does Jesus affirm about His Father’s power, what does He ask, and whose will does He seek?"
      },
      {
        reference: "Mark 15:39", passage: "Mark 15:21-41",
        context: "The chief priests and scribes demand that Jesus come down from the cross so they can see and believe. Mark then records the response of the centurion facing Him.",
        question: "What does the centurion actually witness before he speaks? How does that contrast with the demand in verse 32?"
      }
    ]
  },
  easter: {
    label: "Easter", name: "Easter · The risen Lord",
    readings: [
      {
        reference: "John 20:18", passage: "John 20:1-18",
        context: "Mary Magdalene initially concludes that someone has taken Jesus’ body. Her second report follows an encounter in which Jesus calls her by name and sends her to His brothers.",
        question: "Compare verses 2 and 18. What can Mary now say that she could not say when she first saw the stone removed?"
      },
      {
        reference: "John 20:28-29", passage: "John 20:24-31",
        context: "Thomas missed Jesus’ earlier appearance to the disciples. Jesus invites him to examine His wounds. John records Thomas’s confession without saying whether he touched them.",
        question: "Whom does Jesus bless in verse 29? How do verses 30–31 explain what John offers those readers?"
      },
      {
        reference: "1 Corinthians 15:3-4", passage: "1 Corinthians 15:1-11",
        context: "Paul recalls the gospel the Corinthians received before addressing doubts about the resurrection of the dead. His account continues in verse 5 with witnesses to the risen Christ.",
        question: "Which two events does Paul explicitly relate to the Scriptures? What does he say Christ died for?"
      },
      {
        reference: "1 Corinthians 15:57-58", passage: "1 Corinthians 15:50-58",
        context: "Paul concludes his argument about resurrection by looking ahead to the defeat of death. His call to steadfast service rests on God’s victory through Jesus Christ.",
        question: "How does the thanksgiving in verse 57 support the assurance about labour in the Lord in verse 58?"
      }
    ]
  }
};
