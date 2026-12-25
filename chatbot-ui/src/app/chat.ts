import { Service,inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';


@Service()
export class ChatService {

    private http= inject(HttpClient);
    SendMessage(message:string)
    {
       return  this.http.post<{reply:string, sources:number[]}>('http://localhost:5000/chat',{message});

    }

    UploadPDF(file:File)
    { const formData = new FormData();
        formData.append("file",file);
       return  this.http.post<{chunks:number}>('http://localhost:5000/upload', formData)

    }





}
