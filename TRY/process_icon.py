import os
from PIL import Image, ImageEnhance, ImageOps

def create_icon():
    source_path = 'TRY/original.jpg'
    output_path = 'TRY/icon-1024.png'
    
    if not os.path.exists(source_path):
        print(f"Error: {source_path} not found")
        return

    # Load image
    img = Image.open(source_path).convert('RGB')
    orig_w, orig_h = img.size
    
    # Sampling background color from top-left area
    bg_color = img.getpixel((20, 20))
    print(f"Background color: {bg_color}")

    # The user wants "sufficient margins" for corner masks.
    # We will create a 1024x1024 canvas.
    canvas_size = 1024
    canvas = Image.new('RGB', (canvas_size, canvas_size), bg_color)
    
    # We want the logo highly visible. 
    # Original is tall (747x1024). 
    # In a square, we should probably resize so the content fits nicely.
    # The logo itself is centered in the 747x1024.
    
    # Calculate crop area for the logo to avoid too much empty space from original frame
    # (Visual inspection of the source: the logo is roughly in the middle 60% of height)
    # Let's crop it slightly tighter or just scale the whole thing.
    # Scaling to fit width while maintaining aspect ratio, but ensuring margins.
    
    # Target content size (85% of canvas to ensure safe area)
    target_content_size = int(canvas_size * 0.85)
    
    # Scale width to target_content_size
    scale_factor = target_content_size / orig_w
    # But check if height exceeds target_content_size
    if orig_h * scale_factor > target_content_size:
        scale_factor = target_content_size / orig_h
        
    new_w = int(orig_w * scale_factor)
    new_h = int(orig_h * scale_factor)
    
    resized_img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    # Paste centered
    offset_x = (canvas_size - new_w) // 2
    offset_y = (canvas_size - new_h) // 2
    canvas.paste(resized_img, (offset_x, offset_y))
    
    # Optimization for visibility: Contrast and Sharpness
    # "小さいサイズ（192px, 512px）でも判別できるようにコントラストを最適化"
    enhancer_contrast = ImageEnhance.Contrast(canvas)
    canvas = enhancer_contrast.enhance(1.1) # subtle boost
    
    enhancer_sharpness = ImageEnhance.Sharpness(canvas)
    canvas = enhancer_sharpness.enhance(1.2) # subtle sharpening
    
    # Save primary 1024 icon
    canvas.save(output_path, "PNG")
    print(f"Saved {output_path}")
    
    # Additional sizes as mentioned (192, 512)
    for size in [512, 192]:
        resized_icon = canvas.resize((size, size), Image.Resampling.LANCZOS)
        resized_icon.save(f'TRY/icon-{size}.png', "PNG")
        print(f"Saved TRY/icon-{size}.png")

if __name__ == "__main__":
    create_icon()
