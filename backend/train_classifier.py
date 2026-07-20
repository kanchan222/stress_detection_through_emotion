import os
import cv2
import numpy as np

def load_dataset(dataset_path, img_size=(32, 32)):
    X = []
    y = []
    
    # Define class mappings
    # Class 0: Calm (happy, neutral)
    # Class 1: Stressed (angry, sad, fear)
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
            print(f"Directory not found: {folder_path}")
            continue
            
        files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
        print(f" - Folder '{folder_name}' mapped to label {label}: found {len(files)} images.")
        
        count = 0
        for file in files:
            file_path = os.path.join(folder_path, file)
            img = cv2.imread(file_path, cv2.IMREAD_GRAYSCALE)
            if img is not None:
                img_resized = cv2.resize(img, img_size)
                # Flatten the image to 1D vector
                img_flat = img_resized.flatten().astype(np.float32) / 255.0
                X.append(img_flat)
                y.append(label)
                count += 1
        print(f"   Loaded {count} images from {folder_name}.")
        
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int32)

def train_and_evaluate():
    train_dir = os.path.join("dataset", "train")
    test_dir = os.path.join("dataset", "test")
    
    # 1. Load Train Data
    X_train, y_train = load_dataset(train_dir)
    if len(X_train) == 0:
        print("No training data found. Please check dataset path.")
        return
        
    print(f"Total training samples: {len(X_train)}, features: {X_train.shape[1]}")
    
    # 2. Load Test Data
    X_test, y_test = load_dataset(test_dir)
    print(f"Total testing samples: {len(X_test)}")
    
    # 3. Train SVM Model
    print("Training SVM Model (OpenCV ML)...")
    svm = cv2.ml.SVM_create()
    svm.setType(cv2.ml.SVM_C_SVC)
    svm.setKernel(cv2.ml.SVM_LINEAR)
    svm.setTermCriteria((cv2.TERM_CRITERIA_MAX_ITER, 200, 1e-6))
    
    # Train model
    svm.train(X_train, cv2.ml.ROW_SAMPLE, y_train)
    print("SVM Training complete.")
    
    # 4. Evaluate model
    if len(X_test) > 0:
        print("Evaluating model on test set...")
        _, y_pred = svm.predict(X_test)
        y_pred = y_pred.flatten().astype(np.int32)
        
        accuracy = np.mean(y_pred == y_test) * 100
        print(f"Test Accuracy: {accuracy:.2f}%")
        
        # Print confusion matrix details
        tp = np.sum((y_test == 1) & (y_pred == 1))
        tn = np.sum((y_test == 0) & (y_pred == 0))
        fp = np.sum((y_test == 0) & (y_pred == 1))
        fn = np.sum((y_test == 1) & (y_pred == 0))
        
        print(f"   True Stressed: {tp}, True Calm: {tn}")
        print(f"   False Stressed: {fp}, False Calm: {fn}")
        
    # 5. Save model
    model_path = "stress_svm_model.xml"
    svm.save(model_path)
    print(f"Model saved to {model_path}")

if __name__ == "__main__":
    train_and_evaluate()

