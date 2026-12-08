export async function sendOwnerWhatsAppNotification(text:string){
 const to=process.env.WHATSAPP_OWNER_NUMBER,token=process.env.WHATSAPP_ACCESS_TOKEN,phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID,template=process.env.WHATSAPP_NOTIFY_TEMPLATE;
 if(!to||!token||!phoneId||!template)return {sent:false,reason:"WhatsApp notification settings are incomplete"};
 const version=process.env.WHATSAPP_GRAPH_VERSION||"v27.0";
 const response=await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({messaging_product:"whatsapp",to:to.replace(/[^0-9]/g,""),type:"template",template:{name:template,language:{code:process.env.WHATSAPP_NOTIFY_LANGUAGE||"en"},components:[{type:"body",parameters:[{type:"text",text:text.slice(0,900)}]}]}})});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error?.message||"WhatsApp template notification failed");
 return {sent:true,messageId:result.messages?.[0]?.id};
}
