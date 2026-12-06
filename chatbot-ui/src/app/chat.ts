import { Service,inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';


@Service()
export class ChatService {

    private http= inject(HttpClient);
    SendMessage(message:string)
    {
       return  this.http.post<{reply:string}>('http://localhost:5000/chat',{message});

    }





}
