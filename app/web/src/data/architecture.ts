type Step=[label:string,detail:string]
type Study={stack:string; steps:Step[]; capture?:string; caption?:string}

export const architecture:Record<string,Study>={
  anytimellm:{
    stack:'Python, FastAPI, Next.js, TypeScript, Node.js, PostgreSQL, LangGraph, Gemini, AWS Bedrock, Pinecone, RAG, Meta APIs, Docker',
    steps:[
      ['WhatsApp','The WhatsApp Business integration receives a message. Secure webhooks and tenant isolation keep the conversation scoped to the right business.'],
      ['Intent','The orchestration layer classifies the request so a stock check and a question about a return policy can take different paths.'],
      ['Context','SQL retrieves catalogue data. A separate ingestion and retrieval pipeline supplies relevant passages from the knowledge base. That context goes into the model request.'],
      ['Decision','The workflow can answer, process an order or escalate to a person when confidence is low.']
    ],
    capture:'anytimellm.jpg',caption:'Public product page showing the WhatsApp order flow.'
  },
  zariya:{
    stack:'AWS Bedrock, Amazon Titan, AWS Transcribe, AWS Polly, generative AI, multilingual speech processing',
    steps:[
      ['Speech','The maker describes the product aloud in a familiar language.'],
      ['Transcript','Speech recognition converts the recording into text that the marketplace can use.'],
      ['Listing','The language model uses the product context to generate a description and suggest a price.'],
      ['Playback','Text-to-speech gives the seller a spoken version of the response.']
    ],
    capture:'zariya.jpg',caption:'Public sign-in screen for the Zariya marketplace.'
  },
  janconnect:{
    stack:'React, TypeScript, Supabase, PostgreSQL, TanStack Query',
    steps:[
      ['Report','The reporting flow collects an issue description, a photo and its location.'],
      ['Validation','Supabase handles authentication and helps validate the submitted report.'],
      ['Community','Neighbours can view reported issues and help prioritize them through upvotes.'],
      ['Tracking','Residents follow the status of the reported issue as it changes.']
    ]
  }
}
