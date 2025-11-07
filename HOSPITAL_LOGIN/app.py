# app.py

from flask import Flask, render_template, request, redirect, url_for, jsonify, session
import hashlib
import functools
from data_generator import df_medicos, df_pacientes, df_diagnosticos, df_tratamientos, df_pruebas

app = Flask(__name__)
app.secret_key = 'admin123'


def login_required(view):
    @functools.wraps(view)
    def wrapped_view(**kwargs):
        if session.get('medico_id') is None:
            return redirect(url_for('login'))
        return view(**kwargs)
    return wrapped_view



@app.route('/')
def index():
    if session.get('medico_id'):
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        medico_id = request.form['medico_id'].strip().upper()
        password = request.form['password']
        
       
        hashed_password_input = hashlib.sha256(password.encode('utf-8')).hexdigest()
        
        medico = df_medicos[df_medicos['medico_id'] == medico_id]
        
        if not medico.empty and medico['hashed_password'].iloc[0] == hashed_password_input:
            session['medico_id'] = medico_id
            session['nombre_medico'] = medico['nombre'].iloc[0]
            return jsonify({'success': True, 'redirect': url_for('dashboard')})
        else:
            return jsonify({'success': False, 'message': 'ID o contraseña incorrectos'}), 401
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html', nombre_medico=session['nombre_medico'])



@app.route('/api/pacientes')
@login_required
def get_pacientes():
    medico_id = session['medico_id']
    
   
    mis_pacientes = df_pacientes[df_pacientes['medico_id'] == medico_id]
    
  
    pacientes_data = mis_pacientes.merge(
        df_diagnosticos.groupby('paciente_id')['diagnostico_texto'].first().reset_index(),
        on='paciente_id', how='left'
    ).rename(columns={'diagnostico_texto': 'diagnostico_principal'})
    

    return jsonify(pacientes_data.fillna('').to_dict('records'))

@app.route('/api/paciente/<paciente_id>')
@login_required
def get_paciente_detalle(paciente_id):
 
    paciente_check = df_pacientes[
        (df_pacientes['paciente_id'] == paciente_id) & 
        (df_pacientes['medico_id'] == session['medico_id'])
    ]
    
    if paciente_check.empty:
        return jsonify({'error': 'Paciente no encontrado o no asignado a este médico'}), 403
 
    diagnosticos = df_diagnosticos[df_diagnosticos['paciente_id'] == paciente_id].to_dict('records')
    tratamientos = df_tratamientos[df_tratamientos['paciente_id'] == paciente_id].to_dict('records')
    pruebas = df_pruebas[df_pruebas['paciente_id'] == paciente_id].to_dict('records')
    
    return jsonify({
        'paciente': paciente_check.iloc[0].to_dict(),
        'diagnosticos': diagnosticos,
        'tratamientos': tratamientos,
        'pruebas': pruebas
    })

@app.route('/api/analiticas')
@login_required
def get_analiticas():
    medico_id = session['medico_id']
    
 
    mis_pacientes_ids = df_pacientes[df_pacientes['medico_id'] == medico_id]['paciente_id'].tolist()
    diagnosticos_comunes = df_diagnosticos[
        df_diagnosticos['paciente_id'].isin(mis_pacientes_ids)
    ]['diagnostico_texto'].value_counts().head(5)
    
  
    riesgo_distribucion = df_pacientes[
        df_pacientes['medico_id'] == medico_id
    ]['riesgo_reingreso'].value_counts()
    
    return jsonify({
        'diagnosticos': diagnosticos_comunes.to_dict(),
        'riesgo_reingreso': riesgo_distribucion.to_dict()
    })

if __name__ == '__main__':
   
    app.run(debug=True)