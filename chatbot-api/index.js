require ('dotenv').config();
const express = require('express');
const cors =require('cors');

// const {ChatOpenAI}= require('@langchain/openai')
const {ChatGoogleGenerativeAI ,GoogleGenerativeAIEmbeddings}= require('@langchain/google-genai')
const {SystemMessage, HumanMessage} =require('@langchain/core/messages')

const multer =require ('multer')
const upload= multer ({dest:'uploads/'});

const {PDFLoader} =require('@langchain/community/document_loaders/fs/pdf')
const {RecursiveCharacterTextSplitter } = require('@langchain/textsplitters')
 
const {MemoryVectorStore} =require('@langchain/classic/vectorstores/memory')


const {Chroma} =require ('@langchain/community/vectorstores/chroma')
const { ChromaClient } = require("chromadb");
const client = new ChromaClient({ path: "http://localhost:8000" });
const app= express();
app.use(cors());
app.use(express.json());


/* connect with ai */
const model= new ChatGoogleGenerativeAI(
    {
    model : process.env.GEMINI_MODEL,
    maxRetries :2,
    timeout :30000
    }
)
const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
});
let vectorStore= new Chroma(embeddings,{ collectionName: "pdf-docs",
        url:"http://localhost:8000"})
const SYSTEM_PROMPT = 'You are a helpful assistant. Answer ONLY from the context. If the answer is not in the context, reply only with: I don\'t know.';
app.get('/health',(req,res)=>{
    res.json({status:'ok'});
});

app.post('/chat',async (req,res) =>{
    const {message} =req.body;
    if(!message){
        return res.status(400).json({error :'message is required'})
    }

    if(!vectorStore )
    {
        return res.status(400).json({error:'please upload a file'})
    }
  
    try{

    const docs =await vectorStore.similaritySearch(message,4) 
    console.log(docs.length)
    console.log(docs[0]) 

    const context= docs.map((doc)=>doc.pageContent).join("\n\n---\n\n");
    console.log(context)

     // 4.7 glue the PDF text + the question
    const prompt = `Context:
         ${context}
         Question: ${message}`;
    const aiMsg= await model.invoke(
        [new SystemMessage(SYSTEM_PROMPT
        ),
         new HumanMessage(prompt )
        ]    
    );
    const sources = docs.map((doc) => doc.metadata.pageNumber

    )
    res.json({ reply: aiMsg.text, sources });}
    catch (err) {
        console.error('LLM error:', err.message);
        res.status(502).json({ error: 'AI service failed, please try again' });
    }
});

app.post('/upload',upload.single("file"),
async (req,res)=>
{
    if (!req.file) {
      return res.status(400).json({ error: "No file" });
    }
    const loader=  new PDFLoader(req.file.path);
    const docs= await loader.load();
    console.log(docs.length)
    console.log(docs[0].pageContent.slice(0, 200));
    //  console.log(req.file); // ✓ check

    const spitter= new RecursiveCharacterTextSplitter (
        {chunkSize: 1000,
        chunkOverlap: 200,}
    );
    const chunks= await spitter.splitDocuments(docs)
    console.log(chunks.length);
    console.log(chunks[0].metadata);
    const cleanchunks= chunks.map((chunk)=>({
         pageContent: chunk.pageContent,
         metadata: { pageNumber: chunk.metadata.loc.pageNumber },}))
    // vectorStore = await MemoryVectorStore.fromDocuments(chunks, embeddings)
    try {
       await client.deleteCollection({ name: "pdf-docs" });
        } catch (err) {}
    vectorStore = await Chroma.fromDocuments(cleanchunks, embeddings,{
        collectionName: "pdf-docs",
        url:"http://localhost:8000"
    })
    console.log("stored", vectorStore.memoryVectors.length);
    console.log(vectorStore.memoryVectors[0].embedding.slice(0, 5));
    console.log(vectorStore.memoryVectors[0].embedding.length);
    res.json({  chunks: chunks.length  });

})

const PORT =process.env.PORT ||3000;

app.listen(PORT,()=>{console.log(`server is running on port ${PORT}`)})