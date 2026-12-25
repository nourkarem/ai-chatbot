import { Component ,signal ,inject} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {ChatService} from '../chat';
import { marked } from 'marked';
@Component({
  imports: [FormsModule ],
  selector: 'app-chat',
  styleUrl: './chat.css',
  templateUrl: './chat.html',
})
export class Chat {
messages= signal<{role:string ;text:string; sources?:number[]}[]>([]);
loading =signal<boolean>(false);
uploaded =signal<boolean>(false);

draft :string ='';

private chat =inject(ChatService);

send(){
  const text = this.draft.trim();   
  if (!text) return;                
this.messages.update(old=>[...old ,{role:'user',text:text}])

this.draft='';
this.loading.set(true);

this.chat.SendMessage(text).subscribe(
  {next:res=>{
    this.messages.update(old =>[...old,{role:'bot',text:res.reply,sources:res.sources}])
    this.loading.set(false);
  },
    error:()=>{
      this.messages.update(old => [...old, { role: 'bot', text: 'Something went wrong. Try again.' }]);
      this.loading.set(false);
    }

  }
);


}

toHtml(text: string) {
  return marked.parse(text)  as String;
}

onFile(event:Event){
  const input =event.target as HTMLInputElement; 

  const file = input.files?.[0];
  if (!file) return;
  this.chat.UploadPDF(file).subscribe(()=>{ this.uploaded.set(true);})


}

}
