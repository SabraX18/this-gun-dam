"""Pack the preexisting approved design references into transparent runtime sprites."""
from pathlib import Path
from PIL import Image
import sys
root=Path(sys.argv[1])
out=Path('public/art')
out.mkdir(parents=True,exist_ok=True)
def save(frame,name):
 frame=frame.crop(frame.getbbox())
 frame.thumbnail((74,74),Image.Resampling.NEAREST)
 sheet=Image.new('RGBA',(80,80))
 sheet.alpha_composite(frame,((80-frame.width)//2,79-frame.height))
 sheet.save(out/f'{name}.png',optimize=True)
sabra=Image.open(root/'232D5215-DB02-4D73-9D00-07055BA1043B.jpeg').convert('RGBA')
for i,box in enumerate([(180,785,309,925),(469,785,600,925),(762,785,896,925)]):
 f=sabra.crop(box)
 f.putdata([(r,g,b,0 if max(r,g,b)<56 or (r<30 and g<45 and b<64) else 255) for r,g,b,_ in f.getdata()])
 save(f,'sabra-'+str(i))
for key,name in [('hercules','Hercules H2 Black-Gold Mech Sprite Sheet.png'),('mystic','Mystic X7 Pixel Animation Sheet.png')]:
 source=Image.open(root/name)
 for i in range(3):
  width,height=source.size
  left=width*i//4;right=width*(i+1)//4
  save(source.crop((left,0,right,height//4)),key+'-'+str(i))
