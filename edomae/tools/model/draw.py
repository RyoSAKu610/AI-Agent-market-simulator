"""1. Words → a turnaround sheet (front left, back right, A-pose, white paper), drawn on this machine.

  ZIMAGE_WEIGHTS=<folder of Tongyi-MAI/Z-Image-Turbo> python draw.py sheets.json <out folder> [1280x960] [8]

The weights are Apache 2.0. Needs torch, diffusers and transformers; about 14 GB of memory in half precision.
"""
import sys, json, time, gc, os, torch
from diffusers import ZImagePipeline, ZImageTransformer2DModel, AutoencoderKL
from transformers import AutoTokenizer, Qwen3Model
W=os.environ['ZIMAGE_WEIGHTS']; jobs=json.load(open(sys.argv[1])); out=sys.argv[2]; w,h=map(int,(sys.argv[3:]+['1280x960'])[0].split('x')); steps=int((sys.argv[4:]+['8'])[0]); os.makedirs(out,exist_ok=True); t0=time.time(); say=lambda *a: print(f'{time.time()-t0:6.0f}s',*a,flush=True)
jobs=[j for j in jobs if not os.path.exists(f"{out}/{j['name']}.png")]
with torch.inference_mode():
    te=Qwen3Model.from_pretrained(W+'/text_encoder',dtype=torch.bfloat16,low_cpu_mem_usage=True); p=ZImagePipeline(scheduler=None,vae=None,text_encoder=te,tokenizer=AutoTokenizer.from_pretrained(W+'/tokenizer'),transformer=None)
    for j in jobs: j['e']=[e.clone() for e in p.encode_prompt(j['prompt'],device='cpu',do_classifier_free_guidance=False)[0]]
    del p,te; gc.collect(); say('words read',[tuple(j['e'][0].shape) for j in jobs])
    from diffusers import FlowMatchEulerDiscreteScheduler as Sch
    p=ZImagePipeline(scheduler=Sch.from_pretrained(W+'/scheduler'),vae=AutoencoderKL.from_pretrained(W+'/vae',torch_dtype=torch.float32),text_encoder=None,tokenizer=None,transformer=ZImageTransformer2DModel.from_pretrained(W+'/transformer',torch_dtype=torch.bfloat16,low_cpu_mem_usage=True)); say('ready')
    for j in jobs:
        z=p(prompt_embeds=j['e'],width=w,height=h,num_inference_steps=steps,guidance_scale=0.,generator=torch.Generator().manual_seed(j.get('seed',1)),output_type='latent',callback_on_step_end=lambda s,i,t,k:(say(j['name'],'step',i+1),k)[1]).images
        im=p.vae.decode((z.float()/p.vae.config.scaling_factor)+p.vae.config.shift_factor).sample; from PIL import Image; Image.fromarray(((im[0].permute(1,2,0)/2+.5).clamp(0,1)*255).byte().numpy()).save(f"{out}/{j['name']}.png"); say(j['name'],'drawn')
