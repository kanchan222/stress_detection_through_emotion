# import os
# import cv2
# import numpy as np

# def load_dataset(dataset_path, img_size=(32, 32)):
#     X = []
#     y = []
    
#     # Define class mappings
#     # Class 0: Calm (happy, neutral)
#     # Class 1: Stressed (angry, sad, fear)
#     class_mapping = {
#         'happy': 0,
#         'neutral': 0,
#         'angry': 1,
#         'sad': 1,
#         'fear': 1
#     }
    
#     print(f"Loading dataset from {dataset_path}...")
#     for folder_name, label in class_mapping.items():
#         folder_path = os.path.join(dataset_path, folder_name)
#         if not os.path.isdir(folder_path):
#             print(f"Directory not found: {folder_path}")
#             continue
            
#         files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
#         print(f" - Folder '{folder_name}' mapped to label {label}: found {len(files)} images.")
        
#         count = 0
#         for file in files:
#             file_path = os.path.join(folder_path, file)
#             img = cv2.imread(file_path, cv2.IMREAD_GRAYSCALE)
#             if img is not None:
#                 img_resized = cv2.resize(img, img_size)
#                 # Flatten the image to 1D vector
#                 img_flat = img_resized.flatten().astype(np.float32) / 255.0
#                 X.append(img_flat)
#                 y.append(label)
#                 count += 1
#         print(f"   Loaded {count} images from {folder_name}.")
        
#     return np.array(X, dtype=np.float32), np.array(y, dtype=np.int32)

# def train_and_evaluate():
#     train_dir = os.path.join("dataset", "train")
#     test_dir = os.path.join("dataset", "test")
    
#     # 1. Load Train Data
#     X_train, y_train = load_dataset(train_dir)
#     if len(X_train) == 0:
#         print("No training data found. Please check dataset path.")
#         return
        
#     print(f"Total training samples: {len(X_train)}, features: {X_train.shape[1]}")
    
#     # 2. Load Test Data
#     X_test, y_test = load_dataset(test_dir)
#     print(f"Total testing samples: {len(X_test)}")
    
#     # 3. Train SVM Model
#     print("Training SVM Model (OpenCV ML)...")
#     svm = cv2.ml.SVM_create()
#     svm.setType(cv2.ml.SVM_C_SVC)
#     svm.setKernel(cv2.ml.SVM_LINEAR)
#     svm.setTermCriteria((cv2.TERM_CRITERIA_MAX_ITER, 200, 1e-6))
    
#     # Train model
#     svm.train(X_train, cv2.ml.ROW_SAMPLE, y_train)
#     print("SVM Training complete.")
    
#     # 4. Evaluate model
#     if len(X_test) > 0:
#         print("Evaluating model on test set...")
#         _, y_pred = svm.predict(X_test)
#         y_pred = y_pred.flatten().astype(np.int32)
        
#         accuracy = np.mean(y_pred == y_test) * 100
#         print(f"Test Accuracy: {accuracy:.2f}%")
        
#         # Print confusion matrix details
#         tp = np.sum((y_test == 1) & (y_pred == 1))
#         tn = np.sum((y_test == 0) & (y_pred == 0))
#         fp = np.sum((y_test == 0) & (y_pred == 1))
#         fn = np.sum((y_test == 1) & (y_pred == 0))
        
#         print(f"   True Stressed: {tp}, True Calm: {tn}")
#         print(f"   False Stressed: {fp}, False Calm: {fn}")
        
#     # 5. Save model
#     model_path = "stress_svm_model.xml"
#     svm.save(model_path)
#     print(f"Model saved to {model_path}")

# if __name__ == "__main__":
#     train_and_evaluate()



import os
import cv2
import numpy as np
from sklearn.utils.class_weight import compute_class_weight

def load_dataset(dataset_path, img_size=(64, 64)):
    """Dataset load गर्ने - 64x64 pixels use हुन्छ"""
    X = []
    y = []
    
    # Class mapping: 0 = Calm, 1 = Stressed
    class_mapping = {
        'happy': 0,
        'neutral': 0,
        'angry': 1,
        'sad': 1,
        'fear': 1
    }
    
    print(f"Loading dataset from {dataset_path}...")
    
    for folder_name, label in class_mapping.items():
        folder_path = os.path.join(dataset_path, folder_name)
        if not os.path.isdir(folder_path):
            print(f"  ⚠️ Directory not found: {folder_path}")
            continue
            
        files = [f for f in os.listdir(folder_path) 
                if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        
        print(f"  📁 {folder_name}: {len(files)} images → label {label}")
        
        for file in files:
            file_path = os.path.join(folder_path, file)
            img = cv2.imread(file_path, cv2.IMREAD_GRAYSCALE)
            
            if img is not None:
                # Enhanced preprocessing
                img = cv2.equalizeHist(img)  # Lighting fix
                img_resized = cv2.resize(img, img_size)
                img_resized = cv2.GaussianBlur(img_resized, (3, 3), 0)
                img_flat = img_resized.flatten().astype(np.float32) / 255.0
                X.append(img_flat)
                y.append(label)
    
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int32)

# ✅ FIX 1: Function बाहिर define गर्नुहोस् (train_and_evaluate बाहिर)
def augment_stressed_data_enhanced(X, y):
    """✅ ENHANCED: Stressed class 5x बढाउने - Flip, Rotation, Brightness, Noise, Shift"""
    X_aug = []
    y_aug = []
    
    print("   Augmenting stressed data (5x)...")
    
    for i in range(len(X)):
        # Original
        X_aug.append(X[i])
        y_aug.append(y[i])
        
        if y[i] == 1:  # Stressed class
            img_2d = X[i].reshape(64, 64)
            
            # 1. Horizontal flip
            flipped = cv2.flip(img_2d, 1)
            X_aug.append(flipped.flatten())
            y_aug.append(1)
            
            # 2. Rotation (different angles)
            for angle in [-15, -8, 8, 15]:
                M = cv2.getRotationMatrix2D((32, 32), angle, 1)
                rotated = cv2.warpAffine(img_2d, M, (64, 64))
                X_aug.append(rotated.flatten())
                y_aug.append(1)
            
            # 3. Brightness adjustment
            for brightness in [0.8, 1.2]:
                bright = np.clip(img_2d * brightness, 0, 255)
                X_aug.append(bright.flatten())
                y_aug.append(1)
            
            # 4. Gaussian noise (different levels)
            for noise_level in [0.02, 0.05]:
                noise = np.random.normal(0, noise_level, img_2d.shape)
                noisy = np.clip(img_2d + noise * 255, 0, 255)
                X_aug.append(noisy.flatten())
                y_aug.append(1)
            
            # 5. Shift
            for shift in [-5, 5]:
                M = np.float32([[1, 0, shift], [0, 1, 0]])
                shifted = cv2.warpAffine(img_2d, M, (64, 64))
                X_aug.append(shifted.flatten())
                y_aug.append(1)
    
    return np.array(X_aug, dtype=np.float32), np.array(y_aug, dtype=np.int32)

def augment_stressed_data(X, y):
    """✅ Simple augmentation (3x) - पुरानो version"""
    X_aug = []
    y_aug = []
    
    for i in range(len(X)):
        X_aug.append(X[i])
        y_aug.append(y[i])
        
        if y[i] == 1:
            img_2d = X[i].reshape(64, 64)
            
            # 1. Horizontal flip
            flipped = cv2.flip(img_2d, 1)
            X_aug.append(flipped.flatten())
            y_aug.append(1)
            
            # 2. Rotate ±12 degrees
            rows, cols = img_2d.shape
            M = cv2.getRotationMatrix2D((cols/2, rows/2), 12, 1)
            rotated = cv2.warpAffine(img_2d, M, (cols, rows))
            X_aug.append(rotated.flatten())
            y_aug.append(1)
            
            # 3. Add slight noise
            noise = np.random.normal(0, 0.03, img_2d.shape)
            noisy = np.clip(img_2d + noise * 255, 0, 255)
            X_aug.append(noisy.flatten())
            y_aug.append(1)
    
    return np.array(X_aug, dtype=np.float32), np.array(y_aug, dtype=np.int32)

def train_and_evaluate():
    train_dir = os.path.join("dataset", "train")
    test_dir = os.path.join("dataset", "test")
    
    # 1. Load Training Data
    print("\n🔹 Loading training data...")
    X_train, y_train = load_dataset(train_dir)
    
    if len(X_train) == 0:
        print("❌ No training data found! Please check dataset path.")
        return
    
    print(f"   Original: Total={len(X_train)}, Calm={np.sum(y_train==0)}, Stressed={np.sum(y_train==1)}")
    
    # ✅ FIX 2: Enhanced augmentation use गर्नुहोस्
    print("\n🔹 Augmenting stressed data (ENHANCED 5x)...")
    X_train, y_train = augment_stressed_data_enhanced(X_train, y_train)  # ✅ Enhanced version
    print(f"   After augmentation: Total={len(X_train)}, Calm={np.sum(y_train==0)}, Stressed={np.sum(y_train==1)}")
    
    # 3. Load Test Data
    print("\n🔹 Loading test data...")
    X_test, y_test = load_dataset(test_dir)
    print(f"   Test: Total={len(X_test)}, Calm={np.sum(y_test==0)}, Stressed={np.sum(y_test==1)}")
    
    # 4. Compute class weights
    print("\n🔹 Computing class weights...")
    class_weights = compute_class_weight(
        class_weight='balanced',
        classes=np.unique(y_train),
        y=y_train
    )
    print(f"   Class weights: Calm={class_weights[0]:.2f}, Stressed={class_weights[1]:.2f}")
    
    # 5. Train SVM with RBF kernel
    print("\n🔹 Training SVM model...")
    svm = cv2.ml.SVM_create()
    svm.setType(cv2.ml.SVM_C_SVC)
    svm.setKernel(cv2.ml.SVM_RBF)
    svm.setC(10.0)
    svm.setGamma(0.01)
    svm.setClassWeights(np.array(class_weights, dtype=np.float32))
    svm.setTermCriteria((cv2.TERM_CRITERIA_MAX_ITER, 1000, 1e-6))
    
    svm.train(X_train, cv2.ml.ROW_SAMPLE, y_train)
    print("   ✅ Training complete!")
    
    # 6. Evaluate model
    print("\n🔹 Evaluating model on test set...")
    _, y_pred = svm.predict(X_test)
    y_pred = y_pred.flatten().astype(np.int32)
    
    # Calculate detailed metrics
    tp = np.sum((y_test == 1) & (y_pred == 1))
    tn = np.sum((y_test == 0) & (y_pred == 0))
    fp = np.sum((y_test == 0) & (y_pred == 1))
    fn = np.sum((y_test == 1) & (y_pred == 0))
    
    accuracy = (tp + tn) / len(y_test) * 100
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
    
    # Per-class accuracy
    calm_accuracy = tn / (tn + fp) * 100 if (tn + fp) > 0 else 0
    stressed_accuracy = tp / (tp + fn) * 100 if (tp + fn) > 0 else 0
    
    print(f"\n📊 Results:")
    print(f"   Overall Accuracy: {accuracy:.2f}%")
    print(f"   Calm Accuracy: {calm_accuracy:.2f}%")
    print(f"   Stressed Accuracy: {stressed_accuracy:.2f}%")  # ✅ यो improve हुन्छ
    print(f"   Precision (Stressed): {precision*100:.2f}%")
    print(f"   Recall (Stressed): {recall*100:.2f}%")
    print(f"   F1-Score: {f1*100:.2f}%")
    
    print(f"\n📋 Confusion Matrix:")
    print(f"                 Predicted")
    print(f"                 Calm  Stressed")
    print(f"   Actual Calm   {tn:4}   {fp:4}")
    print(f"          Stressed {fn:4}   {tp:4}")
    
    # 7. Save model
    model_path = "stress_svm_model.xml"
    svm.save(model_path)
    print(f"\n✅ Model saved to {model_path}")
    
    return svm

if __name__ == "__main__":
    train_and_evaluate()
