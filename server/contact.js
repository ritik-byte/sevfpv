import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';

export function createApp({env = process.env, transport} = {}) {
  const app = express();
  app.use(helmet({contentSecurityPolicy:{directives:{'img-src':["'self'",'data:'],'script-src':["'self'"],'style-src':["'self'","'unsafe-inline'"],'connect-src':["'self'"]}}}));
  app.use(express.json({limit:'12kb'}));
  const configured = ['SMTP_HOST','SMTP_USER','SMTP_PASS','SMTP_FROM','CONTACT_TO'].every(k => env[k]);
  const mailer = transport || (configured ? nodemailer.createTransport({host:env.SMTP_HOST,port:Number(env.SMTP_PORT || 587),secure:env.SMTP_SECURE === 'true',auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000}) : null);
  app.get('/api/health', (_req,res) => res.json({status:'ok'}));
  app.post('/api/contact', rateLimit({windowMs:15*60*1000,limit:5,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many messages. Please try again in 15 minutes.'}}), async (req,res) => {
    if(req.headers.origin && req.headers.origin !== env.SITE_ORIGIN) return res.status(403).json({error:'This request is not allowed.'});
    const body = req.body || {};
    const {name,email,phone='',interest,message,website,consent} = body;
    if(website) return res.status(400).json({error:'Unable to send this message.'});
    if(typeof name !== 'string' || name.trim().length < 2 || name.length > 100 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || /[\r\n]/.test(email) || typeof phone !== 'string' || phone.length > 30 || !['Custom drone build','Drone products','Ready-to-fly drone','Other'].includes(interest) || typeof message !== 'string' || message.trim().length < 20 || message.length > 5000 || consent !== true) return res.status(400).json({error:'Please complete all required fields. Your message must be at least 20 characters.'});
    if(!mailer) return res.status(503).json({error:'Our contact form is temporarily unavailable. Please try again later or visit servfpv.store.'});
    try {
      await mailer.sendMail({from:env.SMTP_FROM,to:env.CONTACT_TO,replyTo:email,subject:`SERVFPV enquiry: ${interest}`,text:`Name: ${name.trim()}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\nInterest: ${interest}\n\n${message.trim()}\n\nThe sender consented to being contacted about this enquiry.`});
      res.json({success:true});
    } catch(error) { console.error('Contact delivery failed:', error.code || 'SMTP_ERROR'); res.status(502).json({error:'Your message could not be delivered. Please try again shortly.'}); }
  });
  app.use('/api',(_req,res)=>res.status(404).json({error:'Endpoint not found.'}));
  app.use((error,_req,res,next)=>{if(error instanceof SyntaxError || error.type === 'entity.too.large') return res.status(400).json({error:'Invalid message format.'}); next(error);});
  return app;
}
