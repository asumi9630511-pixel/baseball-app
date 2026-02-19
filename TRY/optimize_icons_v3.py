import os
from PIL import Image, ImageEnhance

def optimize_v3():
    source_path = 'TRY/icon-1024.png'
    if not os.path.exists(source_path):
        print(f"Error: {source_path} not found")
        return

    # Load image
    img = Image.open(source_path).convert('RGB')
    bg_color = img.getpixel((10, 10)) # Sample background
    
    # 1. Detect logo boundaries (non-bg color)
    # We look for anything that isn't the bg_color with some tolerance
    tolerance = 15
    def is_bg(pixel):
        return all(abs(pixel[i] - bg_color[i]) < tolerance for i in range(3))

    w, h = img.size
    left, top, right, bottom = w, h, 0, 0
    
    pixels = img.load()
    found_logo = False
    for y in range(h):
        for x in range(w):
            if not is_bg(pixels[x, y]):
                found_logo = True
                if x < left: left = x
                if x > right: right = x
                if y < top: top = y
                if y > bottom: bottom = y
                
    if not found_logo:
        print("Could not detect logo, using original as is.")
        logo = img
    else:
        print(f"Detected logo at: {left}, {top}, {right}, {bottom}")
        # Crop to logo
        logo = img.crop((left, top, right, bottom))
    
    # 2. Rescale logo to ~84% of target width (1024 * 0.84 = 860)
    target_canvas = 1024
    target_logo_width = int(target_canvas * 0.84)
    
    logo_w, logo_h = logo.size
    scale = target_logo_width / logo_w
    # But check height limit (avoid clipping)
    if logo_h * scale > target_canvas * 0.84:
        scale = (target_canvas * 0.84) / logo_h
        
    new_lw = int(logo_w * scale)
    new_lh = int(logo_h * scale)
    logo_resized = logo.resize((new_lw, new_lh), Image.Resampling.LANCZOS)
    
    # 3. Paste on new canvas
    canvas = Image.new('RGB', (target_canvas, target_canvas), bg_color)
    offset_x = (target_canvas - new_lw) // 2
    offset_y = (target_canvas - new_lh) // 2
    canvas.paste(logo_resized, (offset_x, offset_y))
    
    # 4. Save and generate smaller sizes
    # icon-1024.png
    canvas.save('TRY/icon-1024.png', "PNG")
    print("Saved TRY/icon-1024.png (optimized)")
    
    # Sizes with mild sharpening for small icons
    for size in [512, 192]:
        out = canvas.resize((size, size), Image.Resampling.LANCZOS)
        enhancer = ImageEnhance.Sharpness(out)
        out = enhancer.enhance(1.2)
        out.save(f'TRY/icon-{size}.png', "PNG")
        print(f"Saved TRY/icon-{size}.png")

if __name__ == "__main__":
    optimize_v3()
